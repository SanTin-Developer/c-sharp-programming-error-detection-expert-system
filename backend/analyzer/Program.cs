using System.Globalization;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Microsoft.CodeAnalysis.Text;

namespace Analyzer;

/**
 * Reads C# source from stdin and prints JSON facts about it.
 * Kind "error" is a problem the C# compiler (Roslyn) reported. Kind "observation" describes code
 * the compiler accepts; the rules decide which observations are mistakes.
 *
 * The code is only analyzed. It is never compiled to a file and never executed here.
 * Some errors also come with a small `fix`: text edits (start, end, text) and the before/after
 * text of the touched line, which the app can apply to the editor.
 *
 * The code is treated like a .NET console project with implicit usings and top-level statements.
 */
internal static class Program
{
    private const string ImplicitUsings =
        "global using System;\n" +
        "global using System.Collections.Generic;\n" +
        "global using System.IO;\n" +
        "global using System.Linq;\n" +
        "global using System.Threading.Tasks;\n";

    private static readonly CultureInfo English = CultureInfo.GetCultureInfo("en-US");

    private static string source = "";
    private static SyntaxTree tree = null!;
    private static SyntaxNode root = null!;
    private static SourceText text = null!;
    private static CSharpCompilation compilation = null!;
    private static SemanticModel model = null!;

    private static int Main()
    {
        using (var stdin = Console.OpenStandardInput())
        using (var reader = new StreamReader(stdin, Encoding.UTF8))
            source = reader.ReadToEnd();

        var parseOptions = new CSharpParseOptions(LanguageVersion.Preview);
        tree = CSharpSyntaxTree.ParseText(source, parseOptions, path: "Program.cs", encoding: Encoding.UTF8);
        root = tree.GetRoot();
        text = tree.GetText();
        var globals = CSharpSyntaxTree.ParseText(ImplicitUsings, parseOptions, path: "GlobalUsings.g.cs", encoding: Encoding.UTF8);
        var references = ((string?)AppContext.GetData("TRUSTED_PLATFORM_ASSEMBLIES"))
            ?.Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries)
            .Select(path => MetadataReference.CreateFromFile(path)) ?? [];
        compilation = CSharpCompilation.Create("Program", [tree, globals], references,
            new CSharpCompilationOptions(OutputKind.ConsoleApplication,
                allowUnsafe: false,
                optimizationLevel: OptimizationLevel.Debug,
                nullableContextOptions: NullableContextOptions.Disable,
                concurrentBuild: false,
                deterministic: true));
        model = compilation.GetSemanticModel(tree);

        var problems = new List<Dictionary<string, object?>>();
        foreach (var diagnostic in compilation.GetDiagnostics())
        {
            // CS5001 only means "no entry point", which is not a mistake this analyzer explains.
            if (diagnostic.Severity != DiagnosticSeverity.Error || diagnostic.Location.SourceTree != tree
                || diagnostic.Id == "CS5001") continue;
            problems.Add(Describe(diagnostic));
        }
        problems = [.. problems.OrderBy(problem => (int)problem["line"]!).ThenBy(problem => (int)problem["start"]!)];

        var json = JsonSerializer.Serialize(problems, new JsonSerializerOptions
        {
            Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        });
        using (var stdout = Console.OpenStandardOutput())
        {
            var bytes = Encoding.UTF8.GetBytes(json);
            stdout.Write(bytes, 0, bytes.Length);
            stdout.Flush();
        }
        return 0;
    }

    // ---- One problem reported by the compiler ----

    private static Dictionary<string, object?> Describe(Diagnostic diagnostic)
    {
        var rawSpan = diagnostic.Location.SourceSpan;
        var message = diagnostic.GetMessage(English);
        var facts = new Dictionary<string, object?> { ["error_code"] = diagnostic.Id };

        switch (diagnostic.Id)
        {
            case "CS1002":
                facts["expected_token"] = ";";
                break;
            case "CS1003":
                // "int age = 20" followed by another line is reported as "',' expected" at the end of the line.
                // That is the same slip as a missing ; so it gets the same facts.
                if (message.Contains("',' expected") && AtEndOfLine(rawSpan))
                {
                    facts["error_code"] = "CS1002";
                    facts["expected_token"] = ";";
                }
                else
                {
                    facts["expected_token"] = ",";
                }
                break;
            case "CS1513":
                facts["expected_token"] = "}";
                AddBracketCounts(facts);
                break;
            case "CS1026":
                facts["expected_token"] = ")";
                facts["unclosed_parenthesis"] = CountTokens(SyntaxKind.OpenParenToken) > CountTokens(SyntaxKind.CloseParenToken);
                break;
            case "CS1012":
                AddSingleQuotedText(facts, rawSpan);
                break;
            case "CS0103":
                AddUnknownName(facts, rawSpan);
                break;
            case "CS0117":
                AddUnknownMember(facts, rawSpan);
                break;
            case "CS0029":
            case "CS0266":
                AddConversion(facts, message, rawSpan);
                break;
            case "CS0019":
                AddBinaryOperator(facts, message);
                break;
            case "CS0023":
                AddUnaryOperator(facts, message);
                break;
            case "CS1503":
                AddArgumentConversion(facts, message, rawSpan);
                break;
        }

        var lineIndex = text.Lines.GetLineFromPosition(Math.Clamp(rawSpan.Start, 0, text.Length)).LineNumber;
        var line = text.Lines[lineIndex];
        var start = Math.Clamp(rawSpan.Start, line.Start, line.End);
        var end = Math.Clamp(rawSpan.End, start, line.End);
        return new Dictionary<string, object?>
        {
            ["kind"] = "error",
            ["line"] = lineIndex + 1,
            ["start"] = start,
            ["end"] = end,
            ["message"] = message,
            ["facts"] = facts,
            ["fix"] = BuildFix(rawSpan, facts),
        };
    }

    // ---- Suggested fixes for the mistakes the rules explain ----

    private sealed record TextEdit(int Start, int End, string Text);

    private static Dictionary<string, object?>? BuildFix(TextSpan rawSpan, Dictionary<string, object?> facts)
    {
        var edits = new List<TextEdit>();
        var code = facts["error_code"] as string;
        switch (code)
        {
            case "CS1002":
            {
                // Insert the ; at the end of the line, before its line break.
                var line = text.Lines.GetLineFromPosition(Math.Clamp(rawSpan.Start, 0, text.Length));
                edits.Add(new TextEdit(line.End, line.End, ";"));
                break;
            }
            case "CS1513":
            {
                var missing = 1;
                if (facts.GetValueOrDefault("open_braces") is int open && facts.GetValueOrDefault("close_braces") is int close && open > close)
                    missing = open - close;
                var newline = source.Contains("\r\n", StringComparison.Ordinal) ? "\r\n" : "\n";
                var closing = string.Concat(Enumerable.Repeat("}" + newline, missing - 1)) + "}";
                edits.Add(new TextEdit(source.Length, source.Length, closing));
                break;
            }
            case "CS1026":
            {
                var line = text.Lines.GetLineFromPosition(Math.Clamp(rawSpan.Start, 0, text.Length));
                var position = Math.Clamp(rawSpan.Start, line.Start, line.End);
                edits.Add(new TextEdit(position, position, ")"));
                break;
            }
            case "CS1012":
            {
                var token = TokenAt(rawSpan);
                if (token.IsKind(SyntaxKind.CharacterLiteralToken) && token.Text.Length >= 2)
                {
                    var inner = token.Text.Substring(1, token.Text.Length - 2).Replace("\\'", "'").Replace("\"", "\\\"");
                    edits.Add(new TextEdit(token.Span.Start, token.Span.End, "\"" + inner + "\""));
                }
                break;
            }
            case "CS0103":
            case "CS0117":
            {
                if (facts.GetValueOrDefault("wrong_capitals") is true && facts.GetValueOrDefault("correct_name") is string correct)
                {
                    var token = TokenAt(rawSpan);
                    if (token.Span.Length > 0 && token.Text != correct)
                        edits.Add(new TextEdit(token.Span.Start, token.Span.End, correct));
                }
                break;
            }
            case "CS0029":
            {
                var found = facts.GetValueOrDefault("found_type") as string;
                var required = facts.GetValueOrDefault("required_type") as string;
                if (facts.GetValueOrDefault("place") is "condition" && facts.GetValueOrDefault("is_assignment") is true)
                {
                    // if (age = 20)  ->  if (age == 20)
                    var node = root.FindNode(rawSpan, getInnermostNodeForTie: true);
                    var assignment = node as AssignmentExpressionSyntax ?? node.FirstAncestorOrSelf<AssignmentExpressionSyntax>();
                    if (assignment is not null && assignment.OperatorToken.IsKind(SyntaxKind.EqualsToken))
                        edits.Add(new TextEdit(assignment.OperatorToken.SpanStart, assignment.OperatorToken.Span.End, "=="));
                }
                else if (found == "string" && required == "int" && rawSpan.End <= source.Length)
                {
                    // int age = "20";  ->  int age = 20;
                    var given = source.Substring(rawSpan.Start, rawSpan.End - rawSpan.Start);
                    var literal = Regex.Match(given, "^\"([+-]?\\d+)\"$");
                    if (literal.Success)
                        edits.Add(new TextEdit(rawSpan.Start, rawSpan.End, literal.Groups[1].Value));
                }
                break;
            }
            case "CS0266":
            {
                var found = facts.GetValueOrDefault("found_type") as string;
                var required = facts.GetValueOrDefault("required_type") as string;
                if (found == "double" && required == "int")
                {
                    // int price = 9.99;  ->  double price = 9.99;
                    var node = root.FindNode(rawSpan, getInnermostNodeForTie: true);
                    var declaration = node as VariableDeclarationSyntax ?? node.FirstAncestorOrSelf<VariableDeclarationSyntax>();
                    if (declaration is not null && declaration.Type.ToString() == "int")
                        edits.Add(new TextEdit(declaration.Type.Span.Start, declaration.Type.Span.End, "double"));
                }
                break;
            }
        }
        return edits.Count == 0 ? null : MakeFix(edits);
    }

    private static Dictionary<string, object?> MakeFix(List<TextEdit> edits)
    {
        edits = [.. edits.OrderBy(edit => edit.Start)];
        var first = edits[0];
        var last = edits[^1];
        var startLine = text.Lines.GetLineFromPosition(Math.Clamp(first.Start, 0, text.Length));
        var endLine = text.Lines.GetLineFromPosition(Math.Clamp(last.End, 0, text.Length));
        var from = Math.Min(startLine.Start, endLine.Start);
        var to = Math.Max(startLine.End, endLine.End);
        if (first.Start >= text.Length && text.Lines.Count > 1 && text.Lines[text.Lines.Count - 1].Span.IsEmpty)
        {
            // Code added at the very end of a file that ends with a new line: show it under the last code line.
            startLine = text.Lines[text.Lines.Count - 2];
            from = startLine.Start;
            to = text.Length;
        }
        var before = source.Substring(from, to - from);
        var builder = new StringBuilder(before);
        foreach (var edit in edits.OrderByDescending(edit => edit.Start))
        {
            var editStart = edit.Start - from;
            var editEnd = edit.End - from;
            if (editStart < 0 || editEnd > builder.Length || editStart > editEnd) continue;
            builder.Remove(editStart, editEnd - editStart).Insert(editStart, edit.Text);
        }
        return new Dictionary<string, object?>
        {
            ["edits"] = edits.Select(edit => new Dictionary<string, object?>
            {
                ["start"] = edit.Start,
                ["end"] = edit.End,
                ["text"] = edit.Text,
            }).ToList(),
            ["before"] = before.TrimEnd('\r', '\n'),
            ["after"] = builder.ToString().TrimEnd('\r', '\n'),
        };
    }

    private static bool AtEndOfLine(TextSpan span)
    {
        var position = Math.Clamp(span.Start, 0, text.Length);
        var line = text.Lines.GetLineFromPosition(position);
        return position >= line.End;
    }

    private static void AddBracketCounts(Dictionary<string, object?> facts)
    {
        var open = CountTokens(SyntaxKind.OpenBraceToken);
        var close = CountTokens(SyntaxKind.CloseBraceToken);
        facts["unclosed_brace"] = open > close;
        facts["open_braces"] = open;
        facts["close_braces"] = close;
    }

    private static int CountTokens(SyntaxKind kind) =>
        root.DescendantTokens().Count(token => !token.IsMissing && token.IsKind(kind));

    private static SyntaxToken TokenAt(TextSpan span)
    {
        var position = Math.Clamp(span.Start, 0, Math.Max(0, source.Length - 1));
        return root.FindToken(position);
    }

    /** string s = 'Hello'; */
    private static void AddSingleQuotedText(Dictionary<string, object?> facts, TextSpan span)
    {
        var token = TokenAt(span);
        facts["written"] = token.IsKind(SyntaxKind.CharacterLiteralToken)
            ? token.Text
            : source.Substring(Math.Clamp(span.Start, 0, source.Length), Math.Clamp(span.End - span.Start, 0, source.Length - Math.Clamp(span.Start, 0, source.Length)));
        var variable = token.Parent?.FirstAncestorOrSelf<VariableDeclaratorSyntax>();
        if (variable is not null) facts["name"] = variable.Identifier.ValueText;
    }

    /** console.WriteLine or Console.writeline: the name exists, but with other capital letters. */
    private static void AddUnknownName(Dictionary<string, object?> facts, TextSpan span)
    {
        var name = TokenAt(span).ValueText;
        if (name.Length == 0) name = TokenAt(span).Text;
        facts["name"] = name;
        var (found, correct) = CaseInsensitiveMatch(name, DeclaredNames().Concat(ImportedTypeNames()));
        facts["wrong_capitals"] = found;
        if (correct is not null) facts["correct_name"] = correct;
    }

    private static void AddUnknownMember(Dictionary<string, object?> facts, TextSpan span)
    {
        var token = TokenAt(span);
        var access = token.Parent?.FirstAncestorOrSelf<MemberAccessExpressionSyntax>();
        var name = token.ValueText;
        facts["name"] = name;
        if (access is null)
        {
            facts["wrong_capitals"] = false;
            return;
        }
        facts["owner"] = access.Expression.ToString();
        var type = TypeOf(access.Expression);
        facts["owner_type"] = type?.ToDisplayString(SymbolDisplayFormat.MinimallyQualifiedFormat) ?? "unknown";
        var (found, correct) = CaseInsensitiveMatch(name, type is null ? [] : MemberNames(type));
        facts["wrong_capitals"] = found;
        if (correct is not null) facts["correct_name"] = correct;
    }

    private static (bool found, string? correct) CaseInsensitiveMatch(string name, IEnumerable<string> candidates)
    {
        foreach (var candidate in candidates)
        {
            if (candidate != name && string.Equals(candidate, name, StringComparison.OrdinalIgnoreCase))
                return (true, candidate);
        }
        return (false, null);
    }

    private static IEnumerable<string> DeclaredNames()
    {
        foreach (var node in root.DescendantNodes())
        {
            switch (node)
            {
                case VariableDeclaratorSyntax variable:
                    yield return variable.Identifier.ValueText;
                    break;
                case MethodDeclarationSyntax method:
                    yield return method.Identifier.ValueText;
                    break;
                case LocalFunctionStatementSyntax function:
                    yield return function.Identifier.ValueText;
                    break;
                case BaseTypeDeclarationSyntax type:
                    yield return type.Identifier.ValueText;
                    break;
                case ParameterSyntax parameter:
                    yield return parameter.Identifier.ValueText;
                    break;
                case ForEachStatementSyntax each:
                    yield return each.Identifier.ValueText;
                    break;
                case SingleVariableDesignationSyntax designation:
                    yield return designation.Identifier.ValueText;
                    break;
            }
        }
    }

    /** Type names that are in scope through the implicit usings and the student's own using lines. */
    private static IEnumerable<string> ImportedTypeNames()
    {
        var namespaces = new List<string> { "System", "System.Collections.Generic", "System.IO", "System.Linq", "System.Threading.Tasks" };
        foreach (var directive in root.DescendantNodes().OfType<UsingDirectiveSyntax>())
        {
            if (directive.Alias is not null || directive.StaticKeyword.IsKind(SyntaxKind.StaticKeyword) || directive.Name is null) continue;
            var name = directive.Name.ToString();
            if (directive.GlobalKeyword.IsKind(SyntaxKind.GlobalKeyword) || directive.Parent is CompilationUnitSyntax) namespaces.Add(name);
        }
        foreach (var name in namespaces)
        {
            var space = ResolveNamespace(name);
            if (space is null) continue;
            foreach (var type in space.GetTypeMembers())
                if (type.DeclaredAccessibility == Accessibility.Public) yield return type.Name;
        }
    }

    private static INamespaceSymbol? ResolveNamespace(string name)
    {
        INamespaceSymbol? space = compilation.GlobalNamespace;
        foreach (var part in name.Split('.'))
        {
            if (part.Length == 0) return null;
            space = space.GetNamespaceMembers().FirstOrDefault(child => child.Name == part);
            if (space is null) return null;
        }
        return space;
    }

    private static IEnumerable<string> MemberNames(ITypeSymbol type)
    {
        for (var current = type; current is not null; current = current.BaseType)
        {
            foreach (var member in current.GetMembers())
            {
                if (member is IMethodSymbol { MethodKind: MethodKind.Constructor or MethodKind.PropertyGet or MethodKind.PropertySet or MethodKind.EventAdd or MethodKind.EventRemove })
                    continue;
                yield return member.Name;
            }
        }
    }

    private static ITypeSymbol? TypeOf(ExpressionSyntax expression)
    {
        var symbol = model.GetSymbolInfo(expression).Symbol;
        var fromSymbol = symbol switch
        {
            INamedTypeSymbol named => named,
            ILocalSymbol local => local.Type,
            IFieldSymbol field => field.Type,
            IPropertySymbol property => property.Type,
            IParameterSymbol parameter => parameter.Type,
            _ => null,
        };
        if (fromSymbol is not null && fromSymbol.TypeKind != TypeKind.Error) return fromSymbol;
        var type = model.GetTypeInfo(expression).Type;
        return type is not null && type.TypeKind != TypeKind.Error ? type : null;
    }

    /** int age = "20"; and if (age = 20): what was given, what was needed, and where it stands. */
    private static void AddConversion(Dictionary<string, object?> facts, string message, TextSpan span)
    {
        var match = Regex.Match(message, @"Cannot implicitly convert type '(.+)' to '(.+)'");
        if (match.Success)
        {
            facts["found_type"] = match.Groups[1].Value;
            facts["required_type"] = match.Groups[2].Value;
        }
        AddPlace(facts, span);
    }

    /** 5 && 10 or 5 > 3 > 1: the operator and the two types around it. */
    private static void AddBinaryOperator(Dictionary<string, object?> facts, string message)
    {
        var match = Regex.Match(message, @"^Operator '(.+?)' cannot be applied to operands of type '(.+)' and '(.+)'$");
        if (!match.Success) return;
        facts["operator"] = match.Groups[1].Value;
        facts["left_type"] = match.Groups[2].Value;
        facts["right_type"] = match.Groups[3].Value;
    }

    /** !5: the operator and the type it cannot be applied to. */
    private static void AddUnaryOperator(Dictionary<string, object?> facts, string message)
    {
        var match = Regex.Match(message, @"^Operator '(.+?)' cannot be applied to operand of type '(.+)'$");
        if (!match.Success) return;
        facts["operator"] = match.Groups[1].Value;
        facts["operand_type"] = match.Groups[2].Value;
    }

    /** Show("20"): the type that was passed and the type the parameter needs. */
    private static void AddArgumentConversion(Dictionary<string, object?> facts, string message, TextSpan span)
    {
        var match = Regex.Match(message, @"cannot convert from '(.+)' to '(.+)'");
        if (match.Success)
        {
            facts["found_type"] = match.Groups[1].Value;
            facts["required_type"] = match.Groups[2].Value;
        }
        AddPlace(facts, span);
    }

    private static void AddPlace(Dictionary<string, object?> facts, TextSpan span)
    {
        var node = root.FindNode(span, getInnermostNodeForTie: true);
        var expression = node as ExpressionSyntax ?? node.FirstAncestorOrSelf<ExpressionSyntax>();
        var place = "other";
        string? name = null;
        SyntaxNode? child = expression;
        for (var parent = expression?.Parent; parent is not null; parent = parent.Parent)
        {
            if (parent is ParenthesizedExpressionSyntax)
            {
                child = parent;
                continue;
            }
            if (parent is IfStatementSyntax ifStatement && ifStatement.Condition == child)
            {
                place = "condition";
                name = (expression as AssignmentExpressionSyntax)?.Left.ToString();
                break;
            }
            if (parent is WhileStatementSyntax whileStatement && whileStatement.Condition == child)
            {
                place = "condition";
                name = (expression as AssignmentExpressionSyntax)?.Left.ToString();
                break;
            }
            if (parent is DoStatementSyntax doStatement && doStatement.Condition == child)
            {
                place = "condition";
                name = (expression as AssignmentExpressionSyntax)?.Left.ToString();
                break;
            }
            if (parent is ForStatementSyntax forStatement && forStatement.Condition == child)
            {
                place = "condition";
                name = (expression as AssignmentExpressionSyntax)?.Left.ToString();
                break;
            }
            if (parent is ConditionalExpressionSyntax conditional && conditional.Condition == child)
            {
                place = "condition";
                name = (expression as AssignmentExpressionSyntax)?.Left.ToString();
                break;
            }
            if (parent is EqualsValueClauseSyntax { Parent: VariableDeclaratorSyntax declarator })
            {
                place = "variable_value";
                name = declarator.Identifier.ValueText;
                break;
            }
            if (parent is EqualsValueClauseSyntax { Parent: PropertyDeclarationSyntax property })
            {
                place = "variable_value";
                name = property.Identifier.ValueText;
                break;
            }
            if (parent is AssignmentExpressionSyntax assignment && assignment.Right == child)
            {
                place = "variable_value";
                name = assignment.Left.ToString();
                break;
            }
            if (parent is ExpressionStatementSyntax && child is AssignmentExpressionSyntax statement)
            {
                place = "variable_value";
                name = statement.Left.ToString();
                break;
            }
            if (parent is ReturnStatementSyntax)
            {
                place = "return_value";
                break;
            }
            if (parent is ArrowExpressionClauseSyntax)
            {
                place = "return_value";
                break;
            }
            if (parent is ArgumentSyntax)
            {
                place = "method_argument";
                break;
            }
            break;
        }
        facts["place"] = place;
        facts["is_assignment"] = expression is AssignmentExpressionSyntax;
        if (name is not null) facts["name"] = name;
    }
}

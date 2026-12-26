using System.Net;
using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Infrastructure.Services;

public static class SupportEmails
{
    public static EmailContent Replies(SupportMessage? question, IReadOnlyList<SupportMessage> replies,
        string storefrontUrl)
    {
        IEnumerable<string> replyBlocks = replies.Select(reply => Reply(reply, storefrontUrl));

        return new EmailContent(
            "Support answered your question",
            $"""
             <div style="max-width:480px;font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#10183a">
             <p style="font-size:18px;font-weight:bold">Support answered your question</p>
             {Question(question)}
             {string.Concat(replyBlocks)}
             <p><a href="{storefrontUrl}/?support=open" style="display:inline-block;padding:11px 24px;border-radius:6px;background:#ffd21a;color:#10183a;font-weight:bold;text-decoration:none">Open the chat</a></p>
             <p style="font-size:13px;color:#434b6b">Reply in the chat. Answers to this email are not read.</p>
             </div>
             """);
    }

    private static string Question(SupportMessage? question)
        => question is null ? string.Empty : $"<p>You asked: {ToHtml(question.Text)}</p>";

    private static string Reply(SupportMessage reply, string storefrontUrl)
        => $"""
            <div style="margin:12px 0;padding:12px 14px;border-radius:8px;background:#e4eafa">
            {ToHtml(reply.Text)}
            {ProductLink(reply.Product, storefrontUrl)}
            </div>
            """;

    private static string ProductLink(Product? product, string storefrontUrl)
        => product is null
            ? string.Empty
            : $"""<br><a href="{storefrontUrl}/products/{product.Id}" style="color:#1b3cb4;font-weight:bold">{ToHtml(product.Name)}</a>""";

    private static string ToHtml(string text) => WebUtility.HtmlEncode(text).Replace("\n", "<br>");
}

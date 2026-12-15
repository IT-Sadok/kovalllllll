using DroneBuilder.Domain.Constants;
using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Reviews;

public static class ReviewMappingExtensions
{
    private const int VisibleLetters = 2;

    public static ReviewModel ToModel(this Review review, string? email = null)
    {
        string? authorEmail = email ?? review.User?.Email;

        return new ReviewModel(review.Id, review.Rating, review.Text, MaskEmail(authorEmail),
            DemoAccounts.IsDemo(authorEmail), review.CreatedAt, review.EditedAt);
    }

    private static string MaskEmail(string? email)
    {
        string name = (email ?? string.Empty).Split('@')[0];
        return name[..Math.Min(VisibleLetters, name.Length)] + "***";
    }
}

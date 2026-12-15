using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Reviews;

public static class ReviewMappingExtensions
{
    private const int VisibleLetters = 2;

    public static ReviewModel ToModel(this Review review, string? email = null)
        => new(review.Id, review.Rating, review.Text, MaskEmail(email ?? review.User?.Email), review.CreatedAt,
            review.EditedAt);

    private static string MaskEmail(string? email)
    {
        string name = (email ?? string.Empty).Split('@')[0];
        return name[..Math.Min(VisibleLetters, name.Length)] + "***";
    }
}

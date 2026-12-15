namespace DroneBuilder.Application.Features.Reviews;

public record ReviewModel(
    Guid Id,
    int Rating,
    string? Text,
    string Author,
    bool IsDemo,
    DateTime CreatedAt,
    DateTime? EditedAt);

public record MyReviewModel(bool CanReview, ReviewModel? Review);

public record SaveReviewModel(int Rating, string? Text);

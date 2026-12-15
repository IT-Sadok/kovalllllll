using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Reviews;
using DroneBuilder.Application.Features.Reviews.DeleteReview;
using DroneBuilder.Application.Features.Reviews.GetMyReview;
using DroneBuilder.Application.Features.Reviews.GetProductReviews;
using DroneBuilder.Application.Features.Reviews.SaveReview;
using DroneBuilder.Domain.Entities;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Reviews;

public class ReviewHandlersTests
{
    private static readonly Guid UserId = Guid.NewGuid();

    private readonly IReviewRepository _reviewRepository = Substitute.For<IReviewRepository>();
    private readonly IProductRepository _productRepository = Substitute.For<IProductRepository>();
    private readonly IUserContext _userContext = Substitute.For<IUserContext>();
    private readonly Product _product = new() { Name = "Motor" };

    public ReviewHandlersTests()
    {
        _userContext.UserId.Returns(UserId);
        _userContext.UserEmail.Returns("pilot@example.com");
        _productRepository.GetProductByIdAsync(_product.Id, Arg.Any<CancellationToken>()).Returns(_product);
    }

    private void ReturnPurchased(bool purchased)
        => _reviewRepository.HasPurchasedAsync(_product, UserId, Arg.Any<CancellationToken>()).Returns(purchased);

    private void ReturnMyReview(Review review)
        => _reviewRepository.GetUserReviewAsync(_product, UserId, Arg.Any<CancellationToken>()).Returns(review);

    private Task<Result<ReviewModel>> SaveAsync(int rating, string? text)
        => new SaveReviewCommandHandler(_reviewRepository, _productRepository, _userContext).ExecuteCommandAsync(
            new SaveReviewCommand(_product.Id, new SaveReviewModel(rating, text)), CancellationToken.None);

    private Task<Result> DeleteAsync(Guid reviewId)
        => new DeleteReviewCommandHandler(_reviewRepository, _userContext).ExecuteCommandAsync(
            new DeleteReviewCommand(reviewId), CancellationToken.None);

    [Fact]
    public async Task SaveReview_WhenUserReceivedProduct_ShouldAddReview()
    {
        // Arrange
        ReturnPurchased(true);
        Review? added = null;
        await _reviewRepository.AddAsync(Arg.Do<Review>(r => added = r), Arg.Any<CancellationToken>());

        // Act
        Result<ReviewModel> result = await SaveAsync(5, "  Smooth and quiet  ");

        // Assert
        Assert.True(result.IsSuccess);
        Assert.NotNull(added);
        Assert.Equal((_product.Id, UserId, 5, "Smooth and quiet"), (added.ProductId, added.UserId, added.Rating, added.Text));
        Assert.Null(added.EditedAt);
        Assert.Equal("pi***", result.Value.Author);
        await _reviewRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task SaveReview_WhenUserDidNotReceiveProduct_ShouldReturnForbidden()
    {
        // Arrange
        ReturnPurchased(false);

        // Act
        Result<ReviewModel> result = await SaveAsync(1, null);

        // Assert
        Assert.True(result.HasError<ForbiddenError>());
        await _reviewRepository.DidNotReceive().AddAsync(Arg.Any<Review>(), Arg.Any<CancellationToken>());
        await _reviewRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task SaveReview_WhenUserAlreadyReviewed_ShouldUpdateSameReview()
    {
        // Arrange
        var review = new Review { ProductId = _product.Id, UserId = UserId, Rating = 5, Text = "Great" };
        ReturnMyReview(review);

        // Act
        Result<ReviewModel> result = await SaveAsync(2, "   ");

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(2, review.Rating);
        Assert.Null(review.Text);
        Assert.NotNull(review.EditedAt);
        await _reviewRepository.DidNotReceive().AddAsync(Arg.Any<Review>(), Arg.Any<CancellationToken>());
        await _reviewRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task SaveReview_WhenProductDoesNotExist_ShouldReturnNotFound()
    {
        // Arrange
        _productRepository.GetProductByIdAsync(_product.Id, Arg.Any<CancellationToken>()).Returns((Product?)null);

        // Act
        Result<ReviewModel> result = await SaveAsync(5, null);

        // Assert
        Assert.True(result.HasError<NotFoundError>());
    }

    [Theory]
    [InlineData(0, 0, false)]
    [InlineData(1, 0, true)]
    [InlineData(5, 2000, true)]
    [InlineData(5, 2001, false)]
    [InlineData(6, 0, false)]
    public void SaveReviewValidator_ShouldCheckRatingAndTextLength(int rating, int textLength, bool valid)
    {
        // Act
        bool isValid = new SaveReviewCommandValidator()
            .Validate(new SaveReviewCommand(_product.Id, new SaveReviewModel(rating, new string('a', textLength))))
            .IsValid;

        // Assert
        Assert.Equal(valid, isValid);
    }

    [Theory]
    [InlineData(true, false, true)]
    [InlineData(false, true, true)]
    [InlineData(false, false, false)]
    public async Task DeleteReview_ShouldBeAllowedOnlyForAuthorAndAdmin(bool isAuthor, bool isAdmin, bool allowed)
    {
        // Arrange
        var review = new Review { ProductId = _product.Id, UserId = isAuthor ? UserId : Guid.NewGuid(), Rating = 1 };
        _reviewRepository.GetByIdAsync(review.Id, Arg.Any<CancellationToken>()).Returns(review);
        _userContext.IsAdmin.Returns(isAdmin);

        // Act
        Result result = await DeleteAsync(review.Id);

        // Assert
        Assert.Equal(allowed, result.IsSuccess);
        Assert.Equal(!allowed, result.HasError<ForbiddenError>());
        _reviewRepository.Received(allowed ? 1 : 0).Remove(review);
        await _reviewRepository.Received(allowed ? 1 : 0).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task DeleteReview_WhenReviewDoesNotExist_ShouldReturnNotFound()
    {
        // Act
        Result result = await DeleteAsync(Guid.NewGuid());

        // Assert
        Assert.True(result.HasError<NotFoundError>());
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task GetMyReview_WhenNotReviewedYet_ShouldTellWhetherUserCanReview(bool purchased)
    {
        // Arrange
        ReturnPurchased(purchased);

        // Act
        Result<MyReviewModel> result =
            await new GetMyReviewQueryHandler(_reviewRepository, _productRepository, _userContext)
                .ExecuteAsync(new GetMyReviewQuery(_product.Id), CancellationToken.None);

        // Assert
        Assert.Equal(purchased, result.Value.CanReview);
        Assert.Null(result.Value.Review);
    }

    [Fact]
    public async Task GetProductReviews_ShouldNotExposeAuthorEmail()
    {
        // Arrange
        var pagination = new PaginationParams(2, 5);
        _reviewRepository.GetProductReviewsAsync(_product, pagination, Arg.Any<CancellationToken>())
            .Returns(new PagedResult<Review>
            {
                Items =
                [
                    new Review { Rating = 4, User = new User { Email = "someone@example.com" } },
                    new Review { Rating = 3, User = new User { Email = "a@example.com" } }
                ],
                TotalCount = 7,
                Page = 2,
                PageSize = 5
            });

        // Act
        Result<PagedResult<ReviewModel>> result =
            await new GetProductReviewsQueryHandler(_reviewRepository, _productRepository)
                .ExecuteAsync(new GetProductReviewsQuery(_product.Id, pagination), CancellationToken.None);

        // Assert
        Assert.Equal(["so***", "a***"], result.Value.Items.Select(r => r.Author));
        Assert.Equal((7, 2, 5), (result.Value.TotalCount, result.Value.Page, result.Value.PageSize));
    }
}

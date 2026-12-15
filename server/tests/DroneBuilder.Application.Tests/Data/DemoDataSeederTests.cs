using DroneBuilder.Domain.Constants;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Infrastructure.Data;

namespace DroneBuilder.Application.Tests.Data;

public class DemoDataSeederTests
{
    private static readonly DateTime Now = new(2026, 12, 15, 12, 0, 0, DateTimeKind.Utc);
    private static readonly Guid GroupId = Guid.NewGuid();

    private static readonly List<Product> Products =
    [
        .. Enumerable.Range(1, 6).Select(i => new Product { Name = $"Frame {i}", Category = ProductCategory.Frame, Price = i }),
        .. Enumerable.Range(1, 3).Select(i => new Product
        {
            Name = $"Motor {i}", Category = ProductCategory.Motor, Price = i, GroupId = GroupId
        })
    ];

    [Fact]
    public void Generate_ShouldOnlyReviewProductsTheBuyerReceived()
    {
        (List<User> buyers, List<Review> reviews) = DemoDataSeeder.Generate(Products, Now);

        Assert.NotEmpty(reviews);
        Assert.All(reviews, review =>
        {
            Order order = buyers.Single(b => b.Id == review.UserId).Orders
                .Single(o => o.OrderItems.Any(i => i.ProductId == review.ProductId));

            Assert.Equal(Status.Completed, order.Status);
            Assert.InRange(review.CreatedAt, order.CreatedAt, Now);
            Assert.InRange(review.Rating, 1, 5);
        });
    }

    [Fact]
    public void Generate_ShouldCreateOneReviewPerBuyerForAllVariants()
    {
        (_, List<Review> reviews) = DemoDataSeeder.Generate(Products, Now);
        var keys = Products.ToDictionary(p => p.Id, p => p.GroupId ?? p.Id);

        Assert.Equal(reviews.Count, reviews.Select(r => (r.UserId, keys[r.ProductId])).Distinct().Count());
    }

    [Fact]
    public void Generate_ShouldMarkBuyersAsDemoWithoutPassword()
    {
        (List<User> buyers, _) = DemoDataSeeder.Generate(Products, Now);

        Assert.All(buyers, buyer =>
        {
            Assert.True(DemoAccounts.IsDemo(buyer.Email));
            Assert.Null(buyer.PasswordHash);
        });
    }
}

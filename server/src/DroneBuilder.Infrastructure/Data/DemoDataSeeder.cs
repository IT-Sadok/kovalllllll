using DroneBuilder.Domain.Constants;
using DroneBuilder.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace DroneBuilder.Infrastructure.Data;

public static class DemoDataSeeder
{
    private const int BuyerCount = 24;
    private const int ProductsPerCategory = 4;
    private const int ItemsPerOrder = 4;
    private const int OrderAgeDays = 150;
    private const int MinReviewDelayDays = 3;
    private const double ReviewChance = 0.7;
    private const double TextChance = 0.6;
    private const string ShippingDetails =
        """{"fullName":"Demo customer","addressLine1":"Generated demo order","city":"Demo","country":"Demo"}""";

    private static readonly Dictionary<int, string[]> Texts = new()
    {
        [1] = ["Did not work for me at all.", "Not what I expected."],
        [2] = ["Below my expectations.", "Had to replace it sooner than planned."],
        [3] = ["Works, but nothing special.", "Okay for the price, I expected a bit more."],
        [4] = ["Good quality for the price.", "Solid part, no problems so far.", "Does the job. The packaging could be better."],
        [5] = ["Works great, would buy it again.", "Exactly what I needed for my build.", "Fits perfectly, easy to install."]
    };

    public static async Task SeedAsync(ApplicationDbContext dbContext)
    {
        if (await dbContext.Users.AnyAsync(u => u.Email!.EndsWith(DemoAccounts.EmailSuffix)))
        {
            return;
        }

        List<Product> products = await dbContext.Products
            .AsNoTracking()
            .Where(p => !p.IsDeleted && p.ExternalSource != null)
            .OrderBy(p => p.Id)
            .ToListAsync();

        if (products.Count == 0)
        {
            return;
        }

        (List<User> buyers, List<Review> reviews) = Generate(products, DateTime.UtcNow);
        dbContext.Users.AddRange(buyers);
        dbContext.Reviews.AddRange(reviews);
        await dbContext.SaveChangesAsync();
    }

    public static (List<User> Buyers, List<Review> Reviews) Generate(IEnumerable<Product> products, DateTime now)
    {
        var random = new Random(42);
        List<User> buyers = Enumerable.Range(1, BuyerCount).Select(CreateBuyer).ToList();
        var purchases = buyers.ToDictionary(b => b, _ => new List<(Product Product, double Quality)>());

        IEnumerable<Product[]> picked = products
            .GroupBy(p => p.GroupId ?? p.Id)
            .Select(variants => variants.ToArray())
            .GroupBy(variants => variants[0].Category)
            .SelectMany(category => random.GetItems(category.ToArray(), ProductsPerCategory).Distinct());

        foreach (Product[] variants in picked)
        {
            double popularity = random.NextDouble();
            double quality = 3 + random.NextDouble() * 2;
            int buyerCount = 2 + (int)(popularity * popularity * (BuyerCount - 2));

            foreach (User buyer in buyers.OrderBy(_ => random.Next()).Take(buyerCount).ToList())
            {
                purchases[buyer].Add((variants[random.Next(variants.Length)], quality));
            }
        }

        var reviews = new List<Review>();
        foreach ((User buyer, List<(Product Product, double Quality)> bought) in purchases)
        {
            foreach ((Product Product, double Quality)[] items in bought.Chunk(ItemsPerOrder))
            {
                DateTime orderedAt = now.AddDays(-MinReviewDelayDays - random.NextDouble() * OrderAgeDays);
                buyer.Orders.Add(CreateOrder(items.Select(i => i.Product), orderedAt));

                reviews.AddRange(items
                    .Where(_ => random.NextDouble() < ReviewChance)
                    .Select(i => CreateReview(buyer, i.Product, i.Quality, orderedAt, now, random)));
            }
        }

        return (buyers, reviews);
    }

    private static User CreateBuyer(int number)
    {
        string email = $"demo{number:00}{DemoAccounts.EmailSuffix}";

        return new User
        {
            Id = Guid.NewGuid(),
            UserName = email,
            NormalizedUserName = email.ToUpperInvariant(),
            Email = email,
            NormalizedEmail = email.ToUpperInvariant(),
            SecurityStamp = Guid.NewGuid().ToString()
        };
    }

    private static Order CreateOrder(IEnumerable<Product> products, DateTime orderedAt)
    {
        var items = products.Select(p => new OrderItem
        {
            ProductId = p.Id,
            ProductName = p.Name,
            Quantity = p.Category == ProductCategory.Motor ? 4 : 1,
            PriceAtPurchase = p.Price
        }).ToList();

        return new Order
        {
            Status = Status.Completed,
            ShippingDetails = ShippingDetails,
            OrderItems = items,
            TotalPrice = items.Sum(i => i.PriceAtPurchase * i.Quantity),
            CreatedAt = orderedAt,
            PaymentDueAt = orderedAt
        };
    }

    private static Review CreateReview(User buyer, Product product, double quality, DateTime orderedAt, DateTime now,
        Random random)
    {
        int rating = Math.Clamp((int)Math.Round(quality + random.NextDouble() * 2 - 1), 1, 5);
        double reviewWindowDays = (now - orderedAt).TotalDays - MinReviewDelayDays;

        return new Review
        {
            ProductId = product.Id,
            UserId = buyer.Id,
            Rating = rating,
            Text = random.NextDouble() < TextChance ? Texts[rating][random.Next(Texts[rating].Length)] : null,
            CreatedAt = orderedAt.AddDays(MinReviewDelayDays + random.NextDouble() * Math.Min(reviewWindowDays, 30))
        };
    }
}

using DroneBuilder.Application.Features.Warehouses.ChangeStock;
using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Tests.Features.Warehouses;

public class ChangeStockCommandValidatorTests
{
    private readonly ChangeStockCommandValidator _validator = new();

    [Theory]
    [InlineData(5, StockChangeReason.Delivery, true)]
    [InlineData(-5, StockChangeReason.Delivery, false)]
    [InlineData(5, StockChangeReason.Correction, true)]
    [InlineData(-5, StockChangeReason.Correction, true)]
    [InlineData(-5, StockChangeReason.DamagedOrLost, true)]
    [InlineData(5, StockChangeReason.DamagedOrLost, false)]
    [InlineData(5, StockChangeReason.OrderCancelled, false)]
    [InlineData(-5, StockChangeReason.OrderPlaced, false)]
    [InlineData(0, StockChangeReason.Correction, false)]
    [InlineData(10_001, StockChangeReason.Delivery, false)]
    public void Validate_ShouldAllowOnlyReasonsThatMatchTheChange(int change, StockChangeReason reason, bool expected)
    {
        var command = new ChangeStockCommand([Guid.NewGuid()], change, reason);

        Assert.Equal(expected, _validator.Validate(command).IsValid);
    }

    [Fact]
    public void Validate_WhenNothingIsSelected_ShouldFail()
    {
        Assert.False(_validator.Validate(new ChangeStockCommand([], 5, StockChangeReason.Delivery)).IsValid);
        Assert.False(_validator.Validate(new ChangeStockCommand(null!, 5, StockChangeReason.Delivery)).IsValid);
    }

    [Fact]
    public void Validate_WhenAnItemIsRepeated_ShouldFail()
    {
        var id = Guid.NewGuid();

        Assert.False(_validator.Validate(new ChangeStockCommand([id, id], 5, StockChangeReason.Delivery)).IsValid);
    }
}

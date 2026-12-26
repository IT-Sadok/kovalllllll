using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Orders;
using DroneBuilder.Application.Features.Orders.UpdateOrderStatus;
using DroneBuilder.Application.Features.Orders.UpdateOrderTracking;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Infrastructure.Services;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Orders;

public class OrderTrackingTests
{
    private static readonly TrackingModel Tracking = new("Nova Poshta", "2045");

    private readonly IOrderRepository _orderRepository = Substitute.For<IOrderRepository>();
    private readonly UpdateOrderTrackingCommandHandler _handler;

    public OrderTrackingTests()
    {
        // Arrange
        _handler = new UpdateOrderTrackingCommandHandler(_orderRepository);
    }

    [Theory]
    [InlineData(Status.Sent)]
    [InlineData(Status.Completed)]
    public async Task Update_WhenOrderWasSent_ShouldSaveTracking(Status status)
    {
        // Arrange
        Order order = ReturnOrder(status);

        // Act
        Result result = await _handler.ExecuteCommandAsync(
            new UpdateOrderTrackingCommand(order.Id, Tracking), CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("Nova Poshta", order.Carrier);
        Assert.Equal("2045", order.TrackingNumber);
        await _orderRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData(Status.New)]
    [InlineData(Status.Paid)]
    [InlineData(Status.Cancelled)]
    public async Task Update_WhenOrderWasNotSent_ShouldFail(Status status)
    {
        // Arrange
        Order order = ReturnOrder(status);

        // Act
        Result result = await _handler.ExecuteCommandAsync(
            new UpdateOrderTrackingCommand(order.Id, Tracking), CancellationToken.None);

        // Assert
        Assert.True(result.HasError<BadRequestError>());
        Assert.Null(order.TrackingNumber);
        await _orderRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Update_WhenOrderIsMissing_ShouldFail()
    {
        // Act
        Result result = await _handler.ExecuteCommandAsync(
            new UpdateOrderTrackingCommand(Guid.NewGuid(), Tracking), CancellationToken.None);

        // Assert
        Assert.True(result.HasError<NotFoundError>());
    }

    [Theory]
    [InlineData("Nova Poshta", "2045", true)]
    [InlineData("", null, true)]
    [InlineData("Nova Poshta", " ", false)]
    [InlineData(null, "2045", false)]
    public void Validator_ShouldRequireBothValuesOrNone(string? carrier, string? number, bool valid)
    {
        // Act
        bool isValid = new TrackingModelValidator().Validate(new TrackingModel(carrier, number)).IsValid;

        // Assert
        Assert.Equal(valid, isValid);
    }

    [Theory]
    [InlineData(Status.Sent, true)]
    [InlineData(Status.Completed, false)]
    public void StatusValidator_ShouldAcceptTrackingOnlyForSent(Status status, bool valid)
    {
        // Arrange
        var command = new UpdateOrderStatusCommand(Guid.NewGuid(), status, Tracking);

        // Act
        bool isValid = new UpdateOrderStatusCommandValidator().Validate(command).IsValid;

        // Assert
        Assert.Equal(valid, isValid);
    }

    [Fact]
    public void SentEmail_ShouldShowEncodedTracking()
    {
        // Arrange
        var order = new Order { Carrier = "Fast & Safe", TrackingNumber = "<2045>" };

        // Act
        string html = OrderEmails.Sent(order, "https://shop.test/orders").Html;

        // Assert
        Assert.Contains("<strong>&lt;2045&gt;</strong> (Fast &amp; Safe)", html);
    }

    [Fact]
    public void SentEmail_WithoutTracking_ShouldNotMentionIt()
    {
        // Act
        string html = OrderEmails.Sent(new Order(), "https://shop.test/orders").Html;

        // Assert
        Assert.DoesNotContain("Tracking", html);
    }

    private Order ReturnOrder(Status status)
    {
        var order = new Order { Status = status };
        _orderRepository.GetOrderByIdAsync(order.Id, Arg.Any<CancellationToken>()).Returns(order);
        return order;
    }
}

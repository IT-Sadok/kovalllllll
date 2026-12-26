using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Orders;
using DroneBuilder.Application.Features.Orders.GetOrderCounts;
using DroneBuilder.Domain.Entities;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Orders;

public class GetOrderCountsQueryHandlerTests
{
    [Fact]
    public async Task ExecuteAsync_ShouldReturnZeroForStatusWithoutOrders()
    {
        // Arrange
        IOrderRepository orderRepository = Substitute.For<IOrderRepository>();
        orderRepository.CountByStatusAsync(Arg.Any<CancellationToken>())
            .Returns(new Dictionary<Status, int> { [Status.Paid] = 5, [Status.Sent] = 12, [Status.Cancelled] = 3 });
        var handler = new GetOrderCountsQueryHandler(orderRepository);

        // Act
        Result<OrderCountsModel> result = await handler.ExecuteAsync(new GetOrderCountsQuery(), CancellationToken.None);

        // Assert
        Assert.Equal(new OrderCountsModel(0, 5, 12), result.Value);
    }
}

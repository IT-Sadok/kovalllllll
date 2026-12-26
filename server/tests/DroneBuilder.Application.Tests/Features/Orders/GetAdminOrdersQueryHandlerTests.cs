using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Orders;
using DroneBuilder.Application.Features.Orders.GetAdminOrders;
using DroneBuilder.Domain.Entities;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Orders;

public class GetAdminOrdersQueryHandlerTests
{
    private readonly IOrderRepository _orderRepository = Substitute.For<IOrderRepository>();
    private readonly GetAdminOrdersQueryHandler _handler;

    public GetAdminOrdersQueryHandlerTests()
    {
        // Arrange
        _handler = new GetAdminOrdersQueryHandler(_orderRepository);
        _orderRepository
            .GetPagedOrdersAsync(Arg.Any<PaginationParams>(), Arg.Any<OrderFilter>(), Arg.Any<CancellationToken>())
            .Returns(new PagedResult<Order> { Items = [] });
    }

    [Theory]
    [InlineData(Status.Paid, true)]
    [InlineData(Status.New, false)]
    [InlineData(Status.Completed, false)]
    [InlineData(null, false)]
    public async Task ExecuteAsync_ShouldPutOldestFirstOnlyForPaidOrders(Status? status, bool oldestFirst)
    {
        // Act
        await _handler.ExecuteAsync(new GetAdminOrdersQuery(new PaginationParams(), status, null), CancellationToken.None);

        // Assert
        await AssertFilterAsync(new OrderFilter(status, OldestFirst: oldestFirst));
    }

    [Fact]
    public async Task ExecuteAsync_ShouldTrimSearchAndKeepCustomer()
    {
        // Arrange
        var customerId = Guid.NewGuid();

        // Act
        await _handler.ExecuteAsync(
            new GetAdminOrdersQuery(new PaginationParams(), null, customerId, " 3F8A "), CancellationToken.None);

        // Assert
        await AssertFilterAsync(new OrderFilter(UserId: customerId, Search: "3F8A"));
    }

    private async Task AssertFilterAsync(OrderFilter filter)
    {
        await _orderRepository.Received(1)
            .GetPagedOrdersAsync(Arg.Any<PaginationParams>(), filter, Arg.Any<CancellationToken>());
    }
}

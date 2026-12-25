using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Warehouses;

public class WarehouseValidation
{
    public static Result EnsureEnoughAvailable(WarehouseItem warehouseItem, int requested)
    {
        if (requested <= 0)
        {
            return Result.Fail(new BadRequestError("Quantity must be greater than zero."));
        }

        if (warehouseItem.Quantity < requested)
        {
            return Result.Fail(new BadRequestError("Not enough items in stock."));
        }

        return Result.Ok();
    }
}

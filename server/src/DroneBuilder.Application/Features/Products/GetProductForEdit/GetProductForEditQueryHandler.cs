using System.Text.Json;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Products.GetProductForEdit;

public class GetProductForEditQueryHandler(
    IProductRepository productRepository,
    IWarehouseRepository warehouseRepository)
    : IQueryHandler<GetProductForEditQuery, ProductForEditModel>
{
    public async Task<Result<ProductForEditModel>> ExecuteAsync(GetProductForEditQuery query,
        CancellationToken cancellationToken)
    {
        Product? product = await productRepository.GetProductByIdAsync(query.ProductId, cancellationToken);
        if (product is null)
        {
            return Result.Fail<ProductForEditModel>(new NotFoundError($"Product with id {query.ProductId} not found."));
        }

        ProductModel model = product.ToModel();

        WarehouseItem? warehouseItem =
            await warehouseRepository.GetWarehouseItemByProductIdAsync(product.Id, cancellationToken);
        if (warehouseItem is not null)
        {
            model.StockQuantity = warehouseItem.Quantity;
        }

        Dictionary<string, JsonElement> importedValues = product.Edits
            .ToDictionary(e => e.Field, e => JsonSerializer.Deserialize<JsonElement>(e.ImportedValue));

        return Result.Ok(new ProductForEditModel(model, importedValues));
    }
}

public record GetProductForEditQuery(Guid ProductId);

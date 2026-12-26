using System.Text.Json.Nodes;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Entities.Components;
using FluentResults;
namespace DroneBuilder.Application.Features.Products.UpdateProduct;

public class UpdateProductCommandHandler(IProductRepository productRepository, IUnitOfWork unitOfWork)
    : ICommandHandler<UpdateProductCommand, ProductModel>
{
    public async Task<Result<ProductModel>> ExecuteCommandAsync(UpdateProductCommand command,
        CancellationToken cancellationToken)
    {
        await using ITransaction transaction = await unitOfWork.BeginTransactionAsync(cancellationToken);

        Product? existingProduct = await productRepository.GetProductByIdAsync(command.ProductId, cancellationToken);
        if (existingProduct is null)
        {
            return Result.Fail<ProductModel>(new NotFoundError($"Product with id {command.ProductId} not found."));
        }

        ProductCategory category = command.Model.Category ?? existingProduct.Category;
        ComponentType? specType = category.ToComponentType();
        ComponentSpec? newSpec = command.Model.Spec?.ToEntity(existingProduct.Id);
        if (newSpec is not null && newSpec.Type != specType)
        {
            return Result.Fail<ProductModel>(new BadRequestError(
                $"A {newSpec.Type} spec cannot be set on a product in the {category} category."));
        }

        JsonObject valuesBefore = existingProduct.ReadImportableValues();
        command.Model.UpdateEntity(existingProduct);

        bool specNoLongerFits = existingProduct.Spec is not null && existingProduct.Spec.Type != specType;
        if (newSpec is not null || specNoLongerFits)
        {
            // Both specs have the same key, so the old one must be deleted before the new one is added.
            if (existingProduct.Spec is not null)
            {
                existingProduct.Spec = null;
                await productRepository.SaveChangesAsync(cancellationToken);
            }

            existingProduct.Spec = newSpec;
        }

        existingProduct.RecordEdits(valuesBefore);
        existingProduct.NeedsReview = existingProduct.IsMissingSpec();

        await productRepository.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Result.Ok(existingProduct.ToModel());
    }
}

public record UpdateProductCommand(Guid ProductId, UpdateProductRequestModel Model);

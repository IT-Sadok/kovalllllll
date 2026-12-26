using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Builds.SavedBuilds;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.SendSupportMessage;

public class SendSupportMessageCommandHandler(
    ISupportRepository supportRepository,
    IProductRepository productRepository,
    IOrderRepository orderRepository,
    ISupportNotifier notifier,
    IUserContext userContext)
    : ICommandHandler<SendSupportMessageCommand, SupportMessageModel>
{
    public async Task<Result<SupportMessageModel>> ExecuteCommandAsync(SendSupportMessageCommand command,
        CancellationToken cancellationToken)
    {
        Product? product = null;
        if (command.Model.ProductId is not null)
        {
            product = await productRepository.GetProductByIdAsync(command.Model.ProductId.Value, cancellationToken);
            if (product is null)
            {
                return Result.Fail(new NotFoundError($"Product with id {command.Model.ProductId} not found."));
            }
        }

        Order? order = null;
        if (command.Model.OrderId is not null)
        {
            order = await orderRepository.GetOrderByIdAsync(command.Model.OrderId.Value, cancellationToken);
            if (order is null || order.UserId != userContext.UserId)
            {
                return Result.Fail(new NotFoundError($"Order with id {command.Model.OrderId} not found."));
            }
        }

        SendSupportBuildModel? build = command.Model.Build;
        if (build is not null)
        {
            Result productsResult =
                await BuildProducts.EnsureExistAsync(productRepository, build.Items, cancellationToken);
            if (productsResult.IsFailed)
            {
                return productsResult;
            }
        }

        SupportConversation? conversation =
            await supportRepository.GetByUserIdAsync(userContext.UserId, cancellationToken);
        if (conversation is null)
        {
            conversation = new SupportConversation { UserId = userContext.UserId };
            await supportRepository.AddConversationAsync(conversation, cancellationToken);
        }

        var message = new SupportMessage
        {
            ConversationId = conversation.Id,
            Text = command.Model.Text.Trim(),
            ProductId = product?.Id,
            Product = product,
            OrderId = order?.Id,
            Order = order
        };
        if (build is not null)
        {
            message.BuildName = string.IsNullOrWhiteSpace(build.Name) ? null : build.Name.Trim();
            message.BuildItems = build.Items
                .Select(i => new SupportMessageBuildItem { ProductId = i.ProductId, Quantity = i.Quantity })
                .ToList();
        }

        await supportRepository.AddMessageAsync(message, cancellationToken);

        conversation.IsClosed = false;
        conversation.LastMessageAt = message.CreatedAt;
        await supportRepository.SaveChangesAsync(cancellationToken);

        await notifier.MessageSentAsync(conversation, message, userContext.UserEmail, cancellationToken);

        if (build is not null)
        {
            message = (await supportRepository.GetMessageAsync(message.Id, cancellationToken))!;
        }

        return Result.Ok(message.ToModel());
    }
}

public record SendSupportMessageCommand(SendSupportMessageModel Model);

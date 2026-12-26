namespace DroneBuilder.API.Common.Routes;

public abstract class ApiRoutes
{
    public const string Base = "/api";

    public static class Users
    {
        private const string BaseRoute = Base + "/users";
        public const string SignUp = BaseRoute + "/sign-up";
        public const string SignIn = BaseRoute + "/sign-in";
        public const string ConfirmEmail = BaseRoute + "/confirm-email";
        public const string ResendConfirmation = BaseRoute + "/resend-confirmation";
        public const string ForgotPassword = BaseRoute + "/forgot-password";
        public const string ResetPassword = BaseRoute + "/reset-password";
        public const string SignOut = BaseRoute + "/sign-out";
        public const string Me = BaseRoute + "/me";
    }

    public static class Products
    {
        private const string BaseRoute = Base + "/products";
        public const string GetAll = BaseRoute;
        public const string GetById = BaseRoute + "/{productId:guid}";
        public const string Create = BaseRoute;
        public const string Update = BaseRoute + "/{productId:guid}";
        public const string Delete = BaseRoute + "/{productId:guid}";
        public const string GetDelisted = BaseRoute + "/delisted";
        public const string GetManufacturers = BaseRoute + "/manufacturers";
        public const string Restore = BaseRoute + "/{productId:guid}/restore";
        public const string SetSpec = BaseRoute + "/{productId:guid}/spec";
        public const string RemoveSpec = BaseRoute + "/{productId:guid}/spec";
        public const string SetAttributes = BaseRoute + "/{productId:guid}/attributes";
    }

    public static class Builds
    {
        private const string BaseRoute = Base + "/builds";
        public const string Check = BaseRoute + "/check";
        public const string GetAll = BaseRoute;
        public const string GetById = BaseRoute + "/{buildId:guid}";
        public const string Create = BaseRoute;
        public const string Update = BaseRoute + "/{buildId:guid}";
        public const string Delete = BaseRoute + "/{buildId:guid}";
    }

    public static class Reviews
    {
        private const string ProductRoute = Base + "/products/{productId:guid}/reviews";
        public const string GetByProduct = ProductRoute;
        public const string Mine = ProductRoute + "/mine";
        public const string Delete = Base + "/reviews/{reviewId:guid}";
    }

    public static class Support
    {
        private const string BaseRoute = Base + "/support";
        private const string ConversationRoute = BaseRoute + "/conversations/{conversationId:guid}";
        public const string Hub = BaseRoute + "/hub";
        public const string MyChat = BaseRoute + "/chat";
        public const string SendMessage = MyChat + "/messages";
        public const string MarkMyChatRead = MyChat + "/read";
        public const string GetConversations = BaseRoute + "/conversations";
        public const string GetWaitingCount = BaseRoute + "/conversations/waiting-count";
        public const string GetConversation = ConversationRoute;
        public const string Reply = ConversationRoute + "/messages";
        public const string MarkRead = ConversationRoute + "/read";
        public const string Assign = ConversationRoute + "/assign";
        public const string Close = ConversationRoute + "/close";
    }

    public static class Imports
    {
        private const string BaseRoute = Base + "/imports";
        public const string GetAll = BaseRoute;
        public const string GetById = BaseRoute + "/{importRunId:guid}";
        public const string StartRaceDayQuads = BaseRoute + "/racedayquads";
    }

    public static class Images
    {
        private const string BaseRoute = Base + "/images";
        public const string Upload = BaseRoute + "/upload";
        public const string Delete = BaseRoute + "/{imageId:guid}";
        public const string GetById = BaseRoute + "/{imageId:guid}";
        public const string GetAll = BaseRoute;
        public const string GetImagesByProductId = BaseRoute + "/product/{productId:guid}";
        public const string SetPrimary = BaseRoute + "/{imageId:guid}/set-primary";
    }

    public static class Cart
    {
        private const string BaseRoute = Base + "/carts";
        public const string AddItemToCart = BaseRoute + "/items";
        public const string AddItemsToCart = BaseRoute + "/items/batch";
        public const string GetCart = BaseRoute;
        public const string GetCartItems = BaseRoute + "/items";
        public const string UpdateItemQuantity = BaseRoute + "/items/{productId:guid}";
        public const string RemoveItemFromCart = BaseRoute + "/items/{productId:guid}";
        public const string ClearCart = BaseRoute + "/clear";
    }

    public static class Warehouses
    {
        private const string BaseRoute = Base + "/warehouse";
        public const string Get = BaseRoute;
        public const string GetAllItems = BaseRoute + "/items";
        public const string GetItemById = BaseRoute + "/items/{itemId:guid}";
        public const string AddQuantityToItem = BaseRoute + "/items/{itemId:guid}";
        public const string RemoveQuantityFromItem = BaseRoute + "/items/{itemId:guid}";
        public const string RestockEmptyItems = BaseRoute + "/items/restock";
    }

    public static class Payments
    {
        private const string BaseRoute = Base + "/payments";
        public const string StripeWebhook = BaseRoute + "/stripe/webhook";
    }

    public static class Overview
    {
        public const string Get = Base + "/overview";
    }

    public static class Orders
    {
        private const string BaseRoute = Base + "/orders";
        public const string CreateOrder = BaseRoute;
        public const string GetAllOrders = BaseRoute;
        public const string GetAllAdminOrders = BaseRoute + "/admin";
        public const string GetCounts = BaseRoute + "/admin/counts";
        public const string StartPayment = BaseRoute + "/{orderId:guid}/payment";
        public const string CancelOrder = BaseRoute + "/{orderId:guid}/cancel";
        public const string UpdateStatus = BaseRoute + "/{orderId:guid}/status";
        public const string UpdateTracking = BaseRoute + "/{orderId:guid}/tracking";
    }
}

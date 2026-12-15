namespace DroneBuilder.Application.Common.Pagination;

public class PaginationParams(int page = 1, int pageSize = 20)
{
    public int Page { get; set; } = page;
    public int PageSize { get; set; } = pageSize;
}

import * as React from "react";

export function usePagination<T>(items: T[], pageSize = 10) {
  const [page, setPage] = React.useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));

  React.useEffect(() => {
    if (page > pageCount) setPage(1);
  }, [items.length, pageCount, page]);

  const pageItems = React.useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize]
  );

  return { page, setPage, pageCount, pageItems, totalItems: items.length, pageSize };
}

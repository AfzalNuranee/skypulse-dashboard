import { useState, useCallback } from "react";

/**
 * useSort
 *
 * Simple column-sort state with toggle.
 * Returns { sortField, sortAsc, handleSort, sorted }
 *
 * @param {Array}  items        – array to sort
 * @param {string} defaultField – initial sort field
 */
export function useSort(items, defaultField = "id") {
  const [sortField, setSortField] = useState(defaultField);
  const [sortAsc,   setSortAsc]   = useState(true);

  const handleSort = useCallback((field) => {
    setSortField((prev) => {
      if (prev === field) { setSortAsc((a) => !a); return prev; }
      setSortAsc(true);
      return field;
    });
  }, []);

  const sorted = [...items].sort((a, b) => {
    const av = a[sortField] !== undefined ? a[sortField] : "";
    const bv = b[sortField] !== undefined ? b[sortField] : "";
    const cmp = av > bv ? 1 : av < bv ? -1 : 0;
    return sortAsc ? cmp : -cmp;
  });

  return { sortField, sortAsc, handleSort, sorted };
}

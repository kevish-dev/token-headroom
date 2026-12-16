import type { ComponentProps } from "react";

// Adapted from the shadcn/ui table primitives used by 21st's Data Table (MIT).
// https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/table.tsx
export function Table({ children, ...props }: ComponentProps<"table">) {
  return (
    <div data-slot="table-container" className="comparison-scroll" tabIndex={0} role="region" aria-label="Model comparison">
      <table data-slot="table" className="comparison-table" {...props}>{children}</table>
    </div>
  );
}

export function TableHead(props: ComponentProps<"th">) {
  return <th data-slot="table-head" scope="col" {...props} />;
}

export function TableCell(props: ComponentProps<"td">) {
  return <td data-slot="table-cell" {...props} />;
}

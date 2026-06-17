import React from 'react'

import {
    useReactTable,
    getCoreRowModel,
    flexRender,
    type Table,
    type ColumnDef,
} from '@tanstack/react-table'
import "./stable.css"
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/empty-state';
import {
    ContextMenu,
    ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Spinner } from '../ui/spinner';
import { Checkbox } from '../ui/checkbox';
import { CheckIcon, ChevronDown, ChevronLeftIcon, ChevronRightIcon, ChevronsUpDown, ChevronsUpDownIcon, ChevronUp, Search } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { PopoverClose } from '@radix-ui/react-popover';
import { DualRangeSlider } from '../ui/range';

import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"

export type SColumnDef<T> = ColumnDef<T> & {
    className?: string;
    sortable?: boolean;
    searchable?: boolean;
    searchConfig?: SSearchOption;
    mobileHidden?: boolean;
    // Pin this column to the left so it stays visible on horizontal scroll.
    // stickyLeft is the px offset from the left edge (sum of the widths of the
    // columns pinned before it). Opt-in — untouched columns scroll normally.
    sticky?: boolean;
    stickyLeft?: number;
};

export type SSortConfig = {
    accessorKey: string;
    direction: 'asc' | 'desc';
} | null;

export type SSearchOption = {
    min?: number;
    max?: number;
    list?: {
        [_: string | number]: string | number;
    };
}

export type SSearchConfig = {
    [_: string | number]: {
        value?: string | number;
        min?: number,
        max?: number,
    };
}

export const StableTextEllipsis = ({
    children,
}: {
    children: React.ReactNode;
}) => {
    return (
        <div className="w-full overflow-hidden block text-ellipsis whitespace-nowrap">
            {children}
        </div>
    )
}

export type SCursorPagination = {
    onNext: () => void;
    onPrevious: () => void;
    hasNext: boolean;
    hasPrevious: boolean;
    /** Total record count — shown as an Indian-grouped number (7020000 → 70,20,000). */
    count?: number;
    /** Entity name shown after the count, e.g. "Candidates" → "70,20,000 Candidates". */
    entityLabel?: string;
    /** Number of selected rows. When > 0 the footer shows "<selected> of <count> selected". */
    selectedCount?: number;
    /** 1-based current page, rendered as <currentPage>/<totalPages>. */
    currentPage?: number;
    /** Total page count, rendered as <currentPage>/<totalPages>. */
    totalPages?: number;
    // Optional per-page selector. When `onPageSizeChange` is provided a
    // dropdown renders next to the pager. Callers own the pageSize state —
    // passing it back here just keeps the dropdown in sync.
    pageSize?: number;
    onPageSizeChange?: (size: number) => void;
    pageSizeOptions?: number[];
};

export const STable = <T extends unknown>({
    totalPages,
    currentPage,
    setCurrentPage,
    cursorPagination,
    columnConfig,
    dataSource,
    enableRowSelection,
    selectedRows,
    onSelectionChange,
    enableAllSelect,
    isGlobalAllSelected,
    onGlobalRowDeselect,
    onGlobalRowReselect,
    excludedIds,
    loading,
    className,
    minHeight,
    sortConfig,
    setSortConfig,
    searchConfig,
    setSearchConfig,
    cellDefaultStyle,
    contextMenu,
    onRowClick,
    rowClassName,
    fullWidth = false,
    fillHeight = false,
    stickySelect = false,
}: {
    className?: string;

    // Offset-based pagination props
    totalPages?: number;
    currentPage?: number;
    setCurrentPage?: React.Dispatch<React.SetStateAction<number>>;

    // Cursor-based pagination props (alternative to offset-based)
    cursorPagination?: SCursorPagination;

    // data
    columnConfig: SColumnDef<T>[];
    dataSource: T[];

    // selection
    enableRowSelection?: boolean;
    selectedRows?: Set<number>;
    onSelectionChange?: (rows: Set<number>) => void;

    // all selection
    enableAllSelect?: boolean;

    // when true, every row renders as checked unless its id is in `excludedIds`.
    // Unchecking a checked row calls onGlobalRowDeselect; re-checking an
    // excluded row calls onGlobalRowReselect — both let the parent keep an
    // `allSelected + excludedIds` selection model instead of collapsing to
    // per-row ids when the user touches an individual checkbox.
    isGlobalAllSelected?: boolean;
    onGlobalRowDeselect?: (id: number) => void;
    onGlobalRowReselect?: (id: number) => void;
    excludedIds?: Set<number>;

    // loading
    loading?: boolean;

    // height
    minHeight?: number;

    // sorting
    sortConfig?: SSortConfig;
    setSortConfig?: React.Dispatch<React.SetStateAction<SSortConfig>>;

    // search
    searchConfig?: SSearchConfig;
    setSearchConfig?: React.Dispatch<React.SetStateAction<SSearchConfig>>;

    // cellDefaultStyle
    cellDefaultStyle?: string,

    // context menu - optional component receiving row data
    contextMenu?: React.ComponentType<{ data: T }>,

    // row click callback
    onRowClick?: (data: T) => void,

    // optional per-row class name callback
    rowClassName?: (data: T) => string | undefined,

    // when true, table fills container width on desktop (>=md) and horizontally scrolls on small screens
    fullWidth?: boolean,

    // when true, the table fills the remaining vertical space of its parent
    // (parent must form a height chain — e.g. `flex flex-col h-full`) and the
    // body scrolls when rows overflow. Header stays pinned via sticky.
    // `minHeight` is ignored in this mode.
    fillHeight?: boolean,

    // when true, the internal selection checkbox column is pinned to the left
    // (left:0) so it stays with the other left-pinned columns on horizontal
    // scroll. Pair with `sticky`/`stickyLeft` on the leading data columns.
    stickySelect?: boolean,
}) => {

    const allSelect = selectedRows ?
        dataSource.reduce((acc, r, index) => {
            // @ts-ignore
            const rowIndex = (r as any).id || (r as any)._id || 1 as unknown as number || index;
            return acc && selectedRows.has(rowIndex)
        }, true)
        : false

    if (enableRowSelection) {
        columnConfig = [
            {
                id: 'select',
                sticky: stickySelect || undefined,
                stickyLeft: stickySelect ? 0 : undefined,
                header: ({ }) => (
                    enableAllSelect ? (
                        <div className='flex flex-col items-center'>
                            <Checkbox
                                checked={allSelect}
                                onCheckedChange={(checked) => {
                                    if (selectedRows) {
                                        if (allSelect) {
                                            const newSelectedRows = selectedRows.size ? new Set<number>(selectedRows) : new Set<number>();
                                            if (!checked) {
                                                dataSource.forEach((i) => {
                                                    // @ts-ignore
                                                    const rowIndex = (i.id || i._id || 1) as unknown as number || i.index;
                                                    newSelectedRows.delete(rowIndex);
                                                });
                                            }
                                            onSelectionChange && onSelectionChange(newSelectedRows);
                                        } else {
                                            const newSelectedRows = selectedRows.size ? new Set<number>(selectedRows) : new Set<number>();
                                            if (checked) {
                                                dataSource.forEach((i) => {
                                                    // @ts-ignore
                                                    const rowIndex = (i.id || i._id || 1) as unknown as number || i.index;
                                                    newSelectedRows.add(rowIndex);
                                                });
                                            }
                                            onSelectionChange && onSelectionChange(newSelectedRows);
                                        }
                                    }
                                }}
                            />
                        </div>
                    ) : null
                ),
                cell: ({ row }) => {
                    // @ts-ignore
                    const rowIndex = (row.original.id || row.original._id || 1) as unknown as number || row.index;
                    const isExcluded = excludedIds ? excludedIds.has(rowIndex) : false;
                    const isSelected = isGlobalAllSelected
                        ? !isExcluded
                        : (selectedRows ? selectedRows.has(rowIndex) : false);

                    return (
                        <div onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                                checked={isSelected}
                                onCheckedChange={(checked) => {
                                    if (isGlobalAllSelected) {
                                        if (!checked) {
                                            onGlobalRowDeselect && onGlobalRowDeselect(rowIndex);
                                        } else {
                                            onGlobalRowReselect && onGlobalRowReselect(rowIndex);
                                        }
                                        return;
                                    }
                                    const newSelectedRows = new Set(selectedRows);
                                    if (checked) {
                                        newSelectedRows.add(rowIndex);
                                    } else {
                                        newSelectedRows.delete(rowIndex);
                                    }
                                    onSelectionChange && onSelectionChange(newSelectedRows);
                                }}
                            />
                        </div>
                    );
                },
                size: 42,
                enableResizing: false,
            },
            ...columnConfig
        ]
    }

    const table = useReactTable<T>({
        data: dataSource,
        columns: columnConfig,
        columnResizeMode: 'onChange',
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        manualGrouping: true,
    })

    const columnSizeVars = React.useMemo(() => {
        const headers = table.getFlatHeaders()
        const colSizes: { [key: string]: number } = {}
        for (let i = 0; i < headers.length; i++) {
            const header = headers[i]!
            colSizes[`--header-${header.id}-size`] = header.getSize()
            colSizes[`--col-${header.column.id}-size`] = header.column.getSize()
        }
        return colSizes
    }, [table.getState().columnSizingInfo, table.getState().columnSizing])

    const [isMobile, setIsMobile] = React.useState(
        typeof window !== 'undefined' && window.innerWidth < 640
    );
    React.useEffect(() => {
        const mq = window.matchMedia('(max-width: 639px)');
        const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
        mq.addEventListener('change', handler);
        return () => mq.removeEventListener('change', handler);
    }, []);

    const mobileWidth = React.useMemo(() =>
        columnConfig.reduce((sum, col) => {
            if ((col as SColumnDef<T>).mobileHidden) return sum;
            return sum + (typeof col.size === 'number' ? col.size : 150);
        }, 0),
    [columnConfig]);

    const effectiveWidth = isMobile ? mobileWidth : table.getTotalSize();

    const body = (
        <>
            <div className={cn('relative', fillHeight && 'flex-1 min-h-0 flex flex-col')}>
                <div
                    style={fillHeight ? undefined : { minHeight: minHeight || 500 }}
                    className={cn(
                        "block max-w-full",
                        fillHeight ? "flex-1 min-h-0 overflow-auto" : "overflow-x-scroll",
                        className,
                    )}
                >
                    {loading && <div className='z-50 w-full h-full absolute top-0 left-0'>
                        <Skeleton className="h-full w-full absolute bg-gray-200/50 dark:bg-gray-50/5 inset-0 rounded-md" />
                        <div
                            className='relative flex justify-center items-center h-full'
                        >
                            <Spinner className="size-10" />
                        </div>
                    </div>}
                    <div
                        {...{
                            className: cn(
                                'text-left',
                                !fillHeight && 'overflow-hidden',
                                fullWidth && 'w-full',
                                fillHeight && 'pb-4',
                            ),
                            style: {
                                ...columnSizeVars, //Define column sizes on the <table> element
                                ...(fullWidth
                                    ? { minWidth: effectiveWidth }
                                    : { width: effectiveWidth }),
                                ...(fillHeight ? {} : { height: "50%" }),
                            },
                        }}
                    >
                        <div className={cn(
                            "thead bg-card1 text-muted-foreground border mb-2 bg-card rounded-md",
                            fillHeight && "sticky top-0 z-10",
                        )}>
                            {table.getHeaderGroups().map(headerGroup => (
                                <div
                                    {...{
                                        key: headerGroup.id,
                                        className: 'tr',
                                    }}
                                >
                                    {headerGroup.headers.map(header => {
                                        const col = header.column.columnDef as SColumnDef<T>;
                                        const id = header.column.id;

                                        return (
                                            <div
                                                {...{
                                                    key: header.id,
                                                    className: cn("px-4 py-2 relative", {
                                                        "flex": !col.mobileHidden,
                                                        "hidden sm:flex": col.mobileHidden,
                                                        "border-r": header.id !== headerGroup.headers[headerGroup.headers.length - 1]?.id,
                                                        "sticky bg-card z-[3]": col.sticky,
                                                    }),
                                                    style: {
                                                        width: `calc(var(--header-${header?.id}-size) * 1px)`,
                                                        ...(col.sticky ? { left: col.stickyLeft ?? 0 } : {}),
                                                    },
                                                }}
                                            >


                                                <div className='flex items-center gap-1'>
                                                    <div>
                                                        {header.isPlaceholder
                                                            ? null
                                                            : flexRender(
                                                                header.column.columnDef.header,
                                                                header.getContext()
                                                            )}
                                                    </div>

                                                    {
                                                        col.searchable &&
                                                        (
                                                            <Popover>
                                                                <PopoverTrigger className={cn('cursor-pointer', {
                                                                    "text-primary": searchConfig && searchConfig[id as any]
                                                                })}><Search size={16} /></PopoverTrigger>
                                                                <PopoverContent className='max-w-[350px]'>
                                                                    {col.searchConfig?.min && col.searchConfig?.max ?
                                                                        <RangeSearch
                                                                            column={col}
                                                                            defaultValue={
                                                                                searchConfig && searchConfig[id as any] ?
                                                                                    {
                                                                                        max: searchConfig[id as any].max || 0,
                                                                                        min: searchConfig[id as any].min || 0,
                                                                                    }
                                                                                    : {
                                                                                        min: 0,
                                                                                        max: 0,
                                                                                    }
                                                                            }
                                                                            onSearchChange={(data) => {
                                                                                const newSearchConfig = searchConfig ? { ...searchConfig } : {};
                                                                                newSearchConfig[id as any] = {
                                                                                    max: data.max,
                                                                                    min: data.min,
                                                                                };
                                                                                setSearchConfig && setSearchConfig(newSearchConfig);
                                                                            }}
                                                                            onClear={() => {
                                                                                const newSearchConfig = searchConfig ? { ...searchConfig } : {};
                                                                                delete newSearchConfig[id as any];
                                                                                setSearchConfig && setSearchConfig(newSearchConfig);
                                                                            }}
                                                                        />
                                                                        :
                                                                        (col.searchConfig?.list ?
                                                                            <ListSearch
                                                                                column={col}
                                                                                defaultValue={searchConfig && searchConfig[id as any] ? searchConfig[id as any].value || "" : ""}
                                                                                onSearchChange={(value) => {
                                                                                    const newSearchConfig = searchConfig ? { ...searchConfig } : {};
                                                                                    newSearchConfig[id as any] = { value };
                                                                                    setSearchConfig && setSearchConfig(newSearchConfig);
                                                                                }}
                                                                                onClear={() => {
                                                                                    const newSearchConfig = searchConfig ? { ...searchConfig } : {};
                                                                                    delete newSearchConfig[id as any];
                                                                                    setSearchConfig && setSearchConfig(newSearchConfig);
                                                                                }}
                                                                            />
                                                                            : <TextSearch
                                                                                defaultValue={searchConfig && searchConfig[id as any] ? searchConfig[id as any].value || "" : ""}
                                                                                onSearchChange={(value) => {
                                                                                    const newSearchConfig = searchConfig ? { ...searchConfig } : {};
                                                                                    newSearchConfig[id as any] = { value };
                                                                                    setSearchConfig && setSearchConfig(newSearchConfig);
                                                                                }}
                                                                                onClear={() => {
                                                                                    const newSearchConfig = searchConfig ? { ...searchConfig } : {};
                                                                                    delete newSearchConfig[id as any];
                                                                                    setSearchConfig && setSearchConfig(newSearchConfig);
                                                                                }}
                                                                            />)}
                                                                </PopoverContent>
                                                            </Popover>
                                                        )
                                                    }

                                                    {
                                                        col.sortable &&
                                                        <button className={cn('m-0! py-0! cursor-pointer')} onClick={() => {
                                                            sortConfig?.accessorKey === header.id ?
                                                                (sortConfig?.direction === 'asc' ?
                                                                    setSortConfig && setSortConfig({
                                                                        accessorKey: header.id!,
                                                                        direction: 'desc',
                                                                    }) :
                                                                    setSortConfig && setSortConfig(null)
                                                                )
                                                                :
                                                                setSortConfig && setSortConfig({
                                                                    accessorKey: header.id!,
                                                                    direction: 'asc',
                                                                });
                                                        }}>
                                                            {
                                                                sortConfig?.accessorKey === header.id ?
                                                                    (sortConfig?.direction === 'asc' ?
                                                                        <ChevronUp size={16} className='text-primary' /> :
                                                                        <ChevronDown size={16} className='text-primary' />)
                                                                    :
                                                                    <ChevronsUpDown size={16} />
                                                            }
                                                        </button>
                                                    }
                                                </div>

                                                <div
                                                    {...{
                                                        onDoubleClick: () => header.column.resetSize(),
                                                        onMouseDown: header.getResizeHandler(),
                                                        onTouchStart: header.getResizeHandler(),
                                                        className: `${header.column.columnDef.enableResizing == false ? "" : "resizer"} ${header.column.getIsResizing() ? 'isResizing' : ''
                                                            }`,
                                                    }}
                                                />
                                            </div>
                                        )
                                    })}
                                </div>
                            ))}
                        </div>
                        <TableBody table={table}
                            loading={loading}
                            minHeight={fillHeight ? undefined : minHeight}
                            fillHeight={fillHeight}
                            cellDefaultStyle={cellDefaultStyle}
                            contextMenu={contextMenu}
                            onRowClick={onRowClick}
                            rowClassName={rowClassName}
                        />

                    </div>

                </div>
            </div>

            {cursorPagination ? (
                <CursorPaginationComponent {...cursorPagination} />
            ) : totalPages ? (
                <PaginationComponent
                    setPage={setCurrentPage || (() => { })}
                    page={currentPage || 1}
                    totalPages={totalPages}
                />
            ) : null}

        </>
    );

    return fillHeight ? (
        // Works in two parent shapes:
        // (a) plain block wrapper with a computed height (e.g. `flex-1 min-h-0` div) → `h-full` fills it
        // (b) directly inside a `flex flex-col` parent → `flex-1 min-h-0` makes it the growing child
        <div className="h-full flex-1 min-h-0 flex flex-col">{body}</div>
    ) : body;
}

//un-memoized normal table body component - see memoized version below
function TableBody<T>({ table, loading, minHeight, fillHeight, cellDefaultStyle, contextMenu: ContextMenuComponent, onRowClick, rowClassName }: {
    table: Table<T>,
    loading?: boolean;
    minHeight?: number;
    fillHeight?: boolean;
    cellDefaultStyle?: string;
    contextMenu?: React.ComponentType<{ data: T }>;
    onRowClick?: (data: T) => void;
    rowClassName?: (data: T) => string | undefined;
}) {
    const renderRow = (row: import('@tanstack/react-table').Row<T>) => (
        <div
            key={row.id}
            className={cn('tr border-b bg-white dark:bg-card',
                "last:border-b-0", {
                'cursor-pointer hover:!bg-muted': !!onRowClick,
            }, rowClassName?.(row.original))}
            onClick={() => onRowClick?.(row.original)}
        >
            {row.getVisibleCells().map(cell => {
                const col = cell.column.columnDef as SColumnDef<T>;

                return (
                    <div
                        key={cell.id}
                        className={cn('td px-4 py-2 overflow-hidden border-r last:border-r-0', col.className || "", cellDefaultStyle, {
                                            'hidden sm:block': col.mobileHidden,
                                            'sticky bg-inherit z-[1]': col.sticky,
                                        })}
                        style={{
                            width: `calc(var(--col-${cell.column.id}-size) * 1px)`,
                            minWidth: `calc(var(--col-${cell.column.id}-size) * 1px)`,
                            ...(col.sticky ? { left: col.stickyLeft ?? 0 } : {}),
                        }}
                    >
                        {renderCell(cell)}
                    </div>
                )
            })}
        </div>
    );

    return (
        <div
            className={cn('tbody', !fillHeight && 'overflow-y-auto')}
            style={fillHeight ? undefined : { minHeight }}
        >
            {/* overflow-hidden would make this the sticky scroll-container and
                break left-pinned columns in fillHeight mode — only clip when the
                table isn't the fillHeight scroll owner. */}
            <div className={cn('rounded-md border-y border dark:border-0', !fillHeight && 'overflow-hidden')}>
                {table.getRowModel().rows.length === 0 ? (
                    // While the parent is fetching, the absolute-positioned
                    // overlay above already shows a skeleton + spinner. Don't
                    // also flash "No results" — render a transparent spacer
                    // so the layout height is preserved.
                    loading ? (
                        <div aria-hidden style={{ minHeight }} />
                    ) : (
                        <EmptyState
                            title="No results"
                            description="Try adjusting your search or filters."
                        />
                    )
                ) : (
                    table.getRowModel().rows.map(row => (
                        ContextMenuComponent ? (
                            <ContextMenu key={row.id}>
                                <ContextMenuTrigger asChild>
                                    {renderRow(row)}
                                </ContextMenuTrigger>
                                <ContextMenuComponent data={row.original} />
                            </ContextMenu>
                        ) : renderRow(row)
                    ))
                )}
            </div>
        </div>
    )
}

export function renderCell(cell: any) {
    const colDef = cell.column.columnDef;

    const value = cell.getValue();

    // display / computed column (no accessor)
    const isDisplayColumn =
        colDef.accessorKey == null && colDef.accessorFn == null;

    // always render display columns
    if (isDisplayColumn) {
        return flexRender(colDef.cell, cell.getContext());
    }

    // data column → fallback only when value is missing
    if (value == null) {
        return <div>
            -
        </div>;
    }

    return flexRender(colDef.cell, cell.getContext());
}

const TextSearch: React.FC<{
    onSearchChange: (value: string | number) => void;
    onClear: () => void;
    defaultValue?: string | number;
}> = ({
    defaultValue = "",
    onClear,
    onSearchChange,
}) => {
        const [val, setVal] = React.useState<string | number>(defaultValue);
        return (
            <div className='text-md'>
                <Input
                    placeholder='Search...'
                    className='text-md!'
                    value={val}
                    onChange={(e) => {
                        setVal(e.target.value);
                    }}
                />
                <div className='flex gap-2 mt-3'>
                    <PopoverClose disabled={val == "" || !val} onClick={() => {
                        onClear()
                    }}>
                        <Button variant={"outline"} className='cursor-pointer' disabled={val == "" || !val}>
                            Clear
                        </Button>
                    </PopoverClose>
                    <PopoverClose onClick={() => {
                        onSearchChange(val)
                    }}>
                        <Button variant={"default"} className='cursor-pointer'>Search</Button>
                    </PopoverClose>

                </div>
            </div>
        )
    }

const RangeSearch: React.FC<{
    column: SColumnDef<any>;
    onSearchChange: (_: {
        min: number,
        max: number,
    }) => void;
    onClear: () => void;
    defaultValue?: {
        min: number;
        max: number;
    };
}> = ({
    column,
    defaultValue = {
        min: 0,
        max: 0,
    },
    onClear,
    onSearchChange,
}) => {
        const [val, setVal] = React.useState<{
            min: number;
            max: number;
        }>(defaultValue);

        return (
            <div className='text-md'>
                <DualRangeSlider
                    className='mt-5'
                    label={(v) => v}
                    value={[val.min, val.max]}
                    min={column.searchConfig?.min || 0}
                    max={column.searchConfig?.max || 0}
                    onValueChange={(v) => {
                        const d = v.sort()
                        setVal({
                            min: d[0],
                            max: d[1],
                        })
                    }}
                />

                <div className='flex gap-2 mt-3'>
                    <PopoverClose onClick={() => {
                        onClear()
                    }}>
                        <Button variant={"outline"} className='cursor-pointer'>
                            Clear
                        </Button>
                    </PopoverClose>
                    <PopoverClose onClick={() => {
                        onSearchChange(val)
                    }}>
                        <Button variant={"default"} className='cursor-pointer'>Search</Button>
                    </PopoverClose>

                </div>
            </div>
        )
    }

const ListSearch: React.FC<{
    column: SColumnDef<any>;
    onSearchChange: (value: string | number) => void;
    onClear: () => void;
    defaultValue?: string | number;
}> = ({
    column,
    defaultValue = "",
    onClear,
    onSearchChange,
}) => {

        const [open, setOpen] = React.useState(false)
        const [val, setVal] = React.useState<string | number>(defaultValue);

        return (
            <div className='text-md'>
                <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={open}
                            className="w-full justify-between"
                        >
                            {val
                                ? column.searchConfig?.list && column.searchConfig?.list[val]
                                : "Select..."}
                            <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                        <Command className='w-full'>
                            <CommandInput placeholder="Search framework..." />
                            <CommandList className='w-full'>
                                <CommandEmpty>No option found.</CommandEmpty>
                                <CommandGroup>
                                    {Object.keys(column.searchConfig?.list || {}).map((key) => (
                                        <CommandItem
                                            key={key}
                                            value={key}
                                            onSelect={(currentValue) => {
                                                setVal(currentValue)
                                                setOpen(false)
                                            }}
                                        >
                                            <CheckIcon
                                                className={cn(
                                                    "mr-2 h-4 w-4",
                                                    val === key ? "opacity-100" : "opacity-0"
                                                )}
                                            />
                                            {column.searchConfig?.list && column.searchConfig?.list[key]}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>

                <div className='flex gap-2 mt-3'>
                    <PopoverClose onClick={() => {
                        onClear()
                    }} disabled={val == "" || !val}>
                        <Button variant={"outline"} className='cursor-pointer' disabled={val == "" || !val}>
                            Clear
                        </Button>
                    </PopoverClose>
                    <PopoverClose onClick={() => {
                        onSearchChange(val)
                    }}>
                        <Button variant={"default"} className='cursor-pointer'>Search</Button>
                    </PopoverClose>

                </div>
            </div>
        )
    }

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

/** Formats a number with Indian digit grouping, e.g. 7020000 → "70,20,000". */
const formatIndianNumber = (n: number): string => n.toLocaleString("en-IN");

/**
 * Grouped Previous / "<current> / <total>" / Next control, shared by both the
 * cursor and offset pagination modes. The page indicator renders only when
 * `currentPage` is given; the "/ total" part only when `totalPages` is given.
 */
const PagerControls: React.FC<{
    onPrevious: () => void;
    onNext: () => void;
    hasPrevious: boolean;
    hasNext: boolean;
    currentPage?: number;
    totalPages?: number;
}> = ({ onPrevious, onNext, hasPrevious, hasNext, currentPage, totalPages }) => (
    <div className="flex items-center gap-2">
        <Button
            variant="outline"
            disabled={!hasPrevious}
            onClick={onPrevious}
            className="cursor-pointer"
        >
            <ChevronLeftIcon />
            <span className="hidden sm:block">Previous</span>
        </Button>
        {typeof currentPage === "number" && (
            <span className="px-2 text-[14px] font-medium tabular-nums whitespace-nowrap">
                {currentPage}
                {typeof totalPages === "number" ? ` / ${totalPages}` : ""}
            </span>
        )}
        <Button
            variant="outline"
            disabled={!hasNext}
            onClick={onNext}
            className="cursor-pointer"
        >
            <span className="hidden sm:block">Next</span>
            <ChevronRightIcon />
        </Button>
    </div>
);

const CursorPaginationComponent: React.FC<SCursorPagination> = ({
    onNext,
    onPrevious,
    hasNext,
    hasPrevious,
    count,
    entityLabel,
    selectedCount,
    currentPage,
    totalPages,
    pageSize,
    onPageSizeChange,
    pageSizeOptions,
}) => {
    const showSizeSelect = !!onPageSizeChange && typeof pageSize === "number";
    const options = pageSizeOptions ?? DEFAULT_PAGE_SIZE_OPTIONS;
    // If the caller's pageSize isn't in the list (e.g. a custom default like
    // 13/17), surface it as an option too so the select renders a value.
    const optionSet = showSizeSelect && !options.includes(pageSize)
        ? [...options, pageSize].sort((a, b) => a - b)
        : options;

    // While rows are selected, surface "<selected> of <count> <entity> selected"
    // (used by bulk actions like delete); otherwise "<count> <entity>".
    const entity = entityLabel ? ` ${entityLabel}` : "";
    const hasSelection = typeof selectedCount === "number" && selectedCount > 0;
    const countText = hasSelection
        ? (typeof count === "number"
            ? `${formatIndianNumber(selectedCount)} of ${formatIndianNumber(count)}${entity} selected`
            : `${formatIndianNumber(selectedCount)} selected`)
        : (typeof count === "number" ? `${formatIndianNumber(count)}${entity}` : "");

    return (
        <div className='flex justify-between items-center gap-3 pt-4 pb-2'>
            <span className="text-[14px] text-muted-foreground tabular-nums">
                {countText}
            </span>
            <div className="flex items-center gap-3">
                {showSizeSelect && (
                    <Select
                        value={String(pageSize)}
                        onValueChange={(v) => onPageSizeChange(Number(v))}
                    >
                        <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {optionSet.map((n) => (
                                <SelectItem key={n} value={String(n)}>{n} / page</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                )}
                <PagerControls
                    onPrevious={onPrevious}
                    onNext={onNext}
                    hasPrevious={hasPrevious}
                    hasNext={hasNext}
                    currentPage={currentPage}
                    totalPages={totalPages}
                />
            </div>
        </div>
    )
}

const PaginationComponent: React.FC<{
    setPage: React.Dispatch<React.SetStateAction<number>>;
    page: number;
    totalPages: number;
}> = ({
    setPage,
    page,
    totalPages,
}) => (
    <div className="flex justify-center items-center pt-4 pb-2">
        <PagerControls
            onPrevious={() => { if (page > 1) setPage(page - 1); }}
            onNext={() => { if (page < totalPages) setPage(page + 1); }}
            hasPrevious={page > 1}
            hasNext={page < totalPages}
            currentPage={page}
            totalPages={totalPages}
        />
    </div>
);
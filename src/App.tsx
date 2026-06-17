import { useEffect, useMemo, useState } from "react"
import {
  STable,
  StableTextEllipsis,
  type SColumnDef,
  type SSortConfig,
  type SSearchConfig,
} from "@/components/table/stable"

// ---------------------------------------------------------------------------
// Example data
// ---------------------------------------------------------------------------

type Candidate = {
  id: number
  name: string
  email: string
  experience: number
  salary: number
  status: "active" | "interview" | "hired" | "rejected"
}

const STATUS_LABELS: Record<Candidate["status"], string> = {
  active: "Active",
  interview: "Interview",
  hired: "Hired",
  rejected: "Rejected",
}

const FIRST = ["Aarav", "Diya", "Vivaan", "Anaya", "Aditya", "Isha", "Kabir", "Sara", "Reyansh", "Myra"]
const LAST = ["Sharma", "Patel", "Gupta", "Mehta", "Reddy", "Iyer", "Nair", "Bose", "Khan", "Verma"]
const STATUSES: Candidate["status"][] = ["active", "interview", "hired", "rejected"]

// A fixed, deterministic dataset (no Math.random so the demo is stable across reloads).
const ALL_CANDIDATES: Candidate[] = Array.from({ length: 47 }, (_, i) => {
  const first = FIRST[i % FIRST.length]
  const last = LAST[(i * 3) % LAST.length]
  return {
    id: i + 1,
    name: `${first} ${last}`,
    email: `${first}.${last}`.toLowerCase() + `@example.com`,
    experience: (i % 12) + 1,
    salary: 30000 + ((i * 7919) % 70) * 1000, // 30k..99k, spread out
    status: STATUSES[i % STATUSES.length],
  }
})

const PAGE_SIZE = 10
const SALARY_MIN = 30000
const SALARY_MAX = 100000

// ---------------------------------------------------------------------------
// A fake server: applies search + sort + pagination, with a small delay so the
// loading overlay is visible — exactly how you'd back STable with a real API.
// ---------------------------------------------------------------------------

type FetchResult = { rows: Candidate[]; total: number }

function fetchCandidates(
  page: number,
  search: SSearchConfig,
  sort: SSortConfig,
): Promise<FetchResult> {
  return new Promise((resolve) => {
    setTimeout(() => {
      let rows = [...ALL_CANDIDATES]

      // --- search ---
      const nameSearch = search.name?.value
      if (typeof nameSearch === "string" && nameSearch.trim()) {
        const q = nameSearch.toLowerCase()
        rows = rows.filter((r) => r.name.toLowerCase().includes(q))
      }

      const statusSearch = search.status?.value
      if (statusSearch) {
        rows = rows.filter((r) => r.status === statusSearch)
      }

      const salarySearch = search.salary
      if (salarySearch && (salarySearch.min || salarySearch.max)) {
        const min = salarySearch.min ?? SALARY_MIN
        const max = salarySearch.max ?? SALARY_MAX
        rows = rows.filter((r) => r.salary >= min && r.salary <= max)
      }

      // --- sort ---
      if (sort) {
        const key = sort.accessorKey as keyof Candidate
        rows.sort((a, b) => {
          const av = a[key]
          const bv = b[key]
          const cmp =
            typeof av === "number" && typeof bv === "number"
              ? av - bv
              : String(av).localeCompare(String(bv))
          return sort.direction === "asc" ? cmp : -cmp
        })
      }

      const total = rows.length
      const paged = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
      resolve({ rows: paged, total })
    }, 400)
  })
}

// ---------------------------------------------------------------------------
// The demo page
// ---------------------------------------------------------------------------

export default function App() {
  const [loading, setLoading] = useState(true)
  const [rows, setRows] = useState<Candidate[]>([])
  const [total, setTotal] = useState(0)

  const [page, setPage] = useState(1)
  const [sortConfig, setSortConfig] = useState<SSortConfig>(null)
  const [searchConfig, setSearchConfig] = useState<SSearchConfig>({})
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set())

  // Reset to page 1 whenever a filter/sort changes — otherwise you can land on
  // an empty page after the result set shrinks.
  useEffect(() => {
    setPage(1)
  }, [searchConfig, sortConfig])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchCandidates(page, searchConfig, sortConfig).then((res) => {
      if (cancelled) return
      setRows(res.rows)
      setTotal(res.total)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [page, searchConfig, sortConfig])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const columns: SColumnDef<Candidate>[] = useMemo(
    () => [
      {
        accessorKey: "id",
        header: "ID",
        size: 70,
        minSize: 70,
      },
      {
        accessorKey: "name",
        header: "Name",
        size: 220,
        minSize: 180,
        sortable: true,
        searchable: true, // -> free-text search popover
        cell: ({ row }) => (
          <StableTextEllipsis>
            <span className="font-medium">{row.original.name}</span>
          </StableTextEllipsis>
        ),
      },
      {
        accessorKey: "email",
        header: "Email",
        size: 260,
        minSize: 200,
        cell: ({ row }) => (
          <StableTextEllipsis>{row.original.email}</StableTextEllipsis>
        ),
      },
      {
        accessorKey: "experience",
        header: "Experience",
        size: 130,
        minSize: 110,
        sortable: true,
        cell: ({ row }) => (
          <StableTextEllipsis>
            {row.original.experience} yr{row.original.experience > 1 ? "s" : ""}
          </StableTextEllipsis>
        ),
      },
      {
        accessorKey: "salary",
        header: "Salary",
        size: 150,
        minSize: 120,
        sortable: true,
        searchable: true, // -> dual-range slider, because searchConfig has min+max
        searchConfig: { min: SALARY_MIN, max: SALARY_MAX },
        cell: ({ row }) => (
          <StableTextEllipsis>
            ₹{row.original.salary.toLocaleString("en-IN")}
          </StableTextEllipsis>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        size: 150,
        minSize: 120,
        searchable: true, // -> combobox, because searchConfig has a `list`
        searchConfig: { list: STATUS_LABELS },
        cell: ({ row }) => {
          const status = row.original.status
          const color: Record<Candidate["status"], string> = {
            active: "bg-blue-100 text-blue-700",
            interview: "bg-amber-100 text-amber-700",
            hired: "bg-green-100 text-green-700",
            rejected: "bg-red-100 text-red-700",
          }
          return (
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${color[status]}`}
            >
              {STATUS_LABELS[status]}
            </span>
          )
        },
      },
    ],
    [],
  )

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-10">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold">STable Demo</h1>
        <p className="text-sm text-muted-foreground mt-1">
          A standalone copy of the <code>&lt;STable/&gt;</code> component from the
          ATS admin panel. Try the per-column search icons (text on Name, range
          slider on Salary, dropdown on Status), click sortable headers, resize
          columns by dragging their right edge, select rows, and page through.
        </p>

        <div className="mt-6 rounded-lg border bg-card p-4">
          <STable<Candidate>
            loading={loading}
            columnConfig={columns}
            dataSource={rows}
            minHeight={420}
            fullWidth
            currentPage={page}
            setCurrentPage={setPage}
            totalPages={totalPages}
            enableRowSelection
            enableAllSelect
            selectedRows={selectedRows}
            onSelectionChange={setSelectedRows}
            sortConfig={sortConfig}
            setSortConfig={setSortConfig}
            searchConfig={searchConfig}
            setSearchConfig={setSearchConfig}
            onRowClick={(row) => console.log("row clicked:", row)}
            cellDefaultStyle="flex items-center overflow-hidden text-ellipsis whitespace-nowrap w-full"
          />
        </div>

        <p className="mt-4 text-sm text-muted-foreground">
          {selectedRows.size} row{selectedRows.size === 1 ? "" : "s"} selected ·{" "}
          {total} matching candidate{total === 1 ? "" : "s"}
        </p>
      </div>
    </div>
  )
}

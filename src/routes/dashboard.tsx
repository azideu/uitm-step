import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { useState } from 'react'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { formatRm, shortCampusName } from '../lib/uitm'
import { type DashboardOrderRow, getDashboardData } from '../server/dashboard'

export const Route = createFileRoute('/dashboard')({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ['dashboard-data'],
      queryFn: () => getDashboardData(),
    })
  },
  component: DashboardPage,
})

const columnHelper = createColumnHelper<DashboardOrderRow>()

const orderColumns = [
  columnHelper.accessor('orderId', {
    header: 'Order',
    cell: (info) => (
      <span className="font-mono text-xs font-bold text-[#330066] tabular-nums">
        #{info.getValue()}
      </span>
    ),
  }),
  columnHelper.accessor('gigTitle', {
    header: 'Service',
    cell: (info) => (
      <Link
        to="/gigs/$gigId"
        params={{ gigId: String(info.row.original.gigId) }}
        className="font-semibold text-[#1B112B] hover:text-[#330066] hover:underline"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  columnHelper.accessor('counterpartyName', {
    header: 'Peer',
    cell: (info) => (
      <span className="text-xs text-[#4B3D60]">
        {info.getValue()} · {info.row.original.counterpartyCampus}
      </span>
    ),
  }),
  columnHelper.accessor('status', {
    header: 'Stage',
    cell: (info) => (
      <span className="inline-block border border-[#DCD3EC] bg-[#F2EFF7] px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-[#330066]">
        {info.getValue()}
      </span>
    ),
  }),
  columnHelper.accessor('price', {
    header: 'Amount',
    cell: (info) => (
      <span className="font-mono font-bold text-[#1B112B] tabular-nums">
        {formatRm(info.getValue())}
      </span>
    ),
  }),
]

function OrdersTable({ rows }: { rows: DashboardOrderRow[] }) {
  const table = useReactTable({
    data: rows,
    columns: orderColumns,
    getCoreRowModel: getCoreRowModel(),
  })

  if (rows.length === 0) {
    return (
      <div className="border border-dashed border-[#DCD3EC] bg-white p-8 text-center text-sm text-[#4B3D60]">
        No orders recorded in this workspace mode yet.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto border border-[#DCD3EC] bg-white">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-[#DCD3EC] bg-[#F2EFF7] text-xs font-bold uppercase tracking-wider text-[#330066]">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((header) => (
                <th key={header.id} className="px-4 py-3">
                  {flexRender(
                    header.column.columnDef.header,
                    header.getContext(),
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-[#DCD3EC]">
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="hover:bg-[#F8F6FC]">
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-4 py-3">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DashboardPage() {
  const { currentUser } = Route.useRouteContext()
  const { data } = useSuspenseQuery({
    queryKey: ['dashboard-data'],
    queryFn: () => getDashboardData(),
  })
  const [mode, setMode] = useState<'buying' | 'selling'>('buying')

  if (!data.authenticated) {
    return (
      <div className="min-h-screen bg-[#F2EFF7] text-[#1B112B]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto max-w-2xl px-4 py-16">
          <div className="border border-[#DCD3EC] bg-white p-8">
            <h1 className="text-2xl font-extrabold text-[#330066]">
              Student Workspace
            </h1>
            <p className="mt-2 text-sm text-[#4B3D60]">
              Sign in with your verified <span className="font-mono">@student.uitm.edu.my</span>{' '}
              account to view your buying hires, seller orders, and listings.
            </p>
            <div className="mt-6 flex gap-3">
              <Link
                to="/login"
                className="bg-[#330066] px-5 py-2.5 text-sm font-bold text-white"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="border border-[#330066] px-5 py-2.5 text-sm font-bold text-[#330066]"
              >
                Register Student ID
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-[1344px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E2DAEE] pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#330066]">
              {data.user.name} · Workspace
            </h1>
            <p className="mt-1 font-mono text-xs text-[#4B3D60]">
              ID {data.user.studentId} · {shortCampusName(data.user.campus)} ·{' '}
              {data.myGigs.length} active listings
            </p>
          </div>

          <div className="inline-flex border border-[#330066] bg-white p-1">
            <button
              type="button"
              onClick={() => setMode('buying')}
              className={`cursor-pointer px-4 py-2 text-xs font-bold ${
                mode === 'buying'
                  ? 'bg-[#330066] text-white'
                  : 'text-[#330066] hover:bg-[#F2EFF7]'
              }`}
            >
              Buying ({data.buyingOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('selling')}
              className={`cursor-pointer px-4 py-2 text-xs font-bold ${
                mode === 'selling'
                  ? 'bg-[#330066] text-white'
                  : 'text-[#330066] hover:bg-[#F2EFF7]'
              }`}
            >
              Selling ({data.sellingOrders.length})
            </button>
          </div>
        </div>

        <section className="mt-6">
          <OrdersTable
            rows={mode === 'buying' ? data.buyingOrders : data.sellingOrders}
          />
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-bold text-[#330066]">
            Your Pinned Gigs ({data.myGigs.length})
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.myGigs.map((g) => (
              <Link
                key={g.gigId}
                to="/gigs/$gigId"
                params={{ gigId: String(g.gigId) }}
                className="border border-[#DCD3EC] bg-white p-4 hover:border-[#330066]"
              >
                <div className="text-xs font-semibold text-[#4B3D60]">
                  {g.category}
                </div>
                <div className="mt-1 font-bold text-[#1B112B]">{g.title}</div>
                <div className="mt-3 font-mono text-sm font-bold text-[#330066] tabular-nums">
                  {formatRm(g.price)}
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

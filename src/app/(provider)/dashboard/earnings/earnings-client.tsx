"use client";

import { motion } from "framer-motion";
import { DollarSign, TrendingUp, Calendar, Download } from "lucide-react";

interface CompletedBooking {
  id: string;
  starts_at: string;
  service_type: string;
  agreed_price: number;
  home_visit_surcharge: number;
  service_name: string;
}

interface EarningsClientProps {
  bookings: CompletedBooking[];
  thisMonth: number;
  lastMonth: number;
  allTime: number;
}

function formatCurrency(amount: number): string {
  return `$${amount.toFixed(0)}`;
}

function formatDate(isoTimestamp: string): string {
  return new Date(isoTimestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Denver",
  });
}

function formatServiceType(type: string): string {
  return type === "home_visit" ? "Home visit" : "Salon visit";
}

export default function EarningsClient({
  bookings,
  thisMonth,
  lastMonth,
  allTime,
}: EarningsClientProps) {
  function handleExportCsv() {
    const headers = ["Date", "Service", "Type", "Amount"];
    const rows = bookings.map((b) => [
      formatDate(b.starts_at),
      b.service_name,
      formatServiceType(b.service_type),
      (b.agreed_price + b.home_visit_surcharge).toFixed(2),
    ]);

    const csvContent = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `earnings-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const stats = [
    {
      label: "This month",
      value: formatCurrency(thisMonth),
      icon: Calendar,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Last month",
      value: formatCurrency(lastMonth),
      icon: TrendingUp,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "All time",
      value: formatCurrency(allTime),
      icon: DollarSign,
      color: "bg-purple-50 text-purple-600",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-gray-900 sm:text-3xl">
            Earnings
          </h1>
          <p className="text-sm text-gray-500">
            {bookings.length} completed booking{bookings.length !== 1 ? "s" : ""}
          </p>
        </div>
        {bookings.length > 0 && (
          <button
            onClick={handleExportCsv}
            className="flex min-h-[44px] items-center gap-2 rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-900 transition-colors duration-200 hover:bg-gray-200"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        )}
      </div>

      {/* Stat cards */}
      <div className="mt-6 grid grid-cols-3 gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: i * 0.05 }}
              className="rounded-2xl bg-white p-5 shadow-sm"
            >
              <div className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${stat.color}`}>
                <Icon className="h-4 w-4" />
              </div>
              <p className="mt-3 text-[22px] font-semibold tracking-[-0.02em] text-gray-900">
                {stat.value}
              </p>
              <p className="mt-0.5 text-xs text-gray-500">{stat.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Bookings table */}
      <div className="mt-6 rounded-2xl bg-white shadow-sm">
        {bookings.length === 0 ? (
          <div className="p-10 text-center">
            <DollarSign className="mx-auto mb-3 h-8 w-8 text-gray-300" />
            <p className="text-sm font-semibold text-gray-900">No earnings yet</p>
            <p className="mt-1 text-sm text-gray-500">
              Completed bookings will appear here
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Date
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Service
                  </th>
                  <th className="hidden px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 sm:table-cell">
                    Type
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking, i) => (
                  <motion.tr
                    key={booking.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.15, delay: i * 0.02 }}
                    className="border-b border-gray-50 last:border-0"
                  >
                    <td className="px-5 py-3.5 text-sm text-gray-500">
                      {formatDate(booking.starts_at)}
                    </td>
                    <td className="px-5 py-3.5 text-sm font-semibold text-gray-900">
                      {booking.service_name}
                    </td>
                    <td className="hidden px-5 py-3.5 text-sm text-gray-500 sm:table-cell">
                      {formatServiceType(booking.service_type)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-sm font-semibold text-gray-900">
                      ${(booking.agreed_price + booking.home_visit_surcharge).toFixed(0)}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}

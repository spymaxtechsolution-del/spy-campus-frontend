import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  PlusCircle,
  CreditCard,
  Wallet,
  Receipt,
  ArrowRight,
  TrendingUp,
  FileText,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import { feeManagementService, type FeePaymentReceipt, type FeeStructure } from "@/services/feeManagement";
import { FeeReceiptModal } from "@/components/fees/FeeReceiptModal";

export default function FeeManagementPage() {
  const navigate = useNavigate();
  const [structures, setStructures] = React.useState<FeeStructure[]>([]);
  const [receipts, setReceipts] = React.useState<FeePaymentReceipt[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selectedReceipt, setSelectedReceipt] = React.useState<FeePaymentReceipt | null>(null);
  const [selectedReceiptId, setSelectedReceiptId] = React.useState<string | null>(null);

  React.useEffect(() => {
    async function loadData() {
      try {
        const [structData, receiptData] = await Promise.all([
          feeManagementService.listStructures(),
          feeManagementService.listReceipts(),
        ]);
        setStructures(structData);
        setReceipts(receiptData);
      } catch (err) {
        console.error("Failed to load fee management data", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const totalCollected = receipts.reduce((sum, r) => sum + r.amountPaid, 0);
  const totalStructures = structures.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Management"
        description="Configure academic fee structures, collect student dues, and issue official receipts."
      />

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Recent Collections"
          value={formatCurrency(totalCollected)}
          icon={TrendingUp}
          tone="success"
        />
        <StatCard
          label="Fee Structures"
          value={totalStructures}
          icon={FileText}
          tone="navy"
        />
        <StatCard
          label="Receipts Issued"
          value={receipts.length}
          icon={Receipt}
          tone="sky"
        />
        <StatCard
          label="Active Fee Heads"
          value="6 Active"
          icon={Wallet}
          tone="gold"
        />
      </div>

      {/* Recent Collection History Preview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-bold text-navy-900">Recent Fee Receipts</CardTitle>
            <CardDescription className="text-xs">
              Recently processed student fee collection records.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/admin/fee-management/collection")}
          >
            New Collection
          </Button>
        </CardHeader>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading collection history…</div>
        ) : receipts.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No receipts generated yet"
            description="Fee receipts will appear here once student payments are collected."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receipt No</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Fee Description</TableHead>
                  <TableHead>Paid Amount</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {receipts.slice(0, 5).map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs font-semibold text-navy-800">
                      {r.receiptNo}
                    </TableCell>
                    <TableCell className="font-medium text-navy-900">{r.studentName}</TableCell>
                    <TableCell>
                      Class {r.className}
                    </TableCell>
                    <TableCell>{r.section || "—"}</TableCell>
                    <TableCell>{r.feeName}</TableCell>
                    <TableCell className="font-semibold text-success-600">
                      {formatCurrency(r.amountPaid)}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center rounded-md bg-navy-100/70 px-2 py-0.5 text-xs font-medium text-navy-800">
                        {r.paymentMode}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{formatDate(r.paymentDate)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-royal-600 hover:text-royal-700 font-medium text-xs"
                        onClick={() => {
                          setSelectedReceipt(r);
                          setSelectedReceiptId(r.receiptNo || r.id);
                        }}
                      >
                        <Receipt className="h-3.5 w-3.5 mr-1" />
                        View Receipt
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Receipt Modal */}
      <FeeReceiptModal
        receiptId={selectedReceiptId}
        receipt={selectedReceipt}
        open={Boolean(selectedReceipt || selectedReceiptId)}
        onOpenChange={(v) => {
          if (!v) {
            setSelectedReceipt(null);
            setSelectedReceiptId(null);
          }
        }}
      />
    </div>
  );
}

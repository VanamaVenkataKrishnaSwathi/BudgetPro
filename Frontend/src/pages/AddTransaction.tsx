import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "@/components/Layout/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { getAuthHeaders, addTransaction, updateTransaction } from "@/lib/api";
import { useEffect } from "react";

const AddTransaction = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    type: "expense",
    amount: "",
    category: "",
    date: new Date().toISOString().split("T")[0],
    description: "",
  });

  // ✅ UPDATED handleSubmit (connects frontend → backend)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.amount || !formData.category) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      if (!user?._id) {
        toast.error("You must be logged in to add transactions");
        return;
      }

      const payload = {
        ...formData,
        amount: Number(formData.amount),
        user: user._id,
        // narrow `type` into the exact union expected by the API types
        type: formData.type as "income" | "expense",
      };

      // If we're editing, update existing transaction
      if (transactionId) {
        await updateTransaction(transactionId, payload);
        toast.success("Transaction updated successfully!");
        navigate("/transactions");
        return;
      }

      // Else create new
      await addTransaction(payload);
      toast.success("Transaction added successfully!");
      navigate("/transactions");
    } catch (err) {
      toast.error("Something went wrong. Try again!");
    }
  };

  // Edit mode: if there's an :id param, fetch the transaction and populate form
  const { id: transactionId } = useParams();

  useEffect(() => {
    const loadTransaction = async () => {
      if (!transactionId) return;
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/transactions/${transactionId}`, {
          headers: { ...getAuthHeaders() },
        });
        if (!res.ok) throw new Error("Could not load transaction");
        const txn = await res.json();
        setFormData({
          type: txn.type || "expense",
          amount: String(txn.amount ?? ""),
          category: txn.category || "",
          date: new Date(txn.date).toISOString().split("T")[0],
          description: txn.description || "",
        });
      } catch (err) {
        console.error("Failed to load transaction for edit:", err);
        toast.error("Failed to load transaction");
      }
    };

    loadTransaction();
  }, [transactionId]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <Button
          variant="ghost"
          className="mb-6 gap-2"
          onClick={() => navigate("/transactions")}
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Transactions
        </Button>

        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="text-2xl">
              {transactionId ? "Edit Transaction" : "Add New Transaction"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Transaction Type */}
              <div className="space-y-2">
                <Label>Transaction Type</Label>
                <RadioGroup
                  value={formData.type}
                  onValueChange={(value) => setFormData({ ...formData, type: value })}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="expense" id="expense" />
                    <Label htmlFor="expense" className="cursor-pointer">
                      Expense
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="income" id="income" />
                    <Label htmlFor="income" className="cursor-pointer">
                      Income
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Amount */}
              <div className="space-y-2">
                <Label htmlFor="amount">Amount *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  required
                />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {formData.type === "expense" ? (
                      <>
                        <SelectItem value="food">Food & Dining</SelectItem>
                        <SelectItem value="transport">Transportation</SelectItem>
                        <SelectItem value="bills">Bills & Utilities</SelectItem>
                        <SelectItem value="shopping">Shopping</SelectItem>
                        <SelectItem value="entertainment">Entertainment</SelectItem>
                        <SelectItem value="health">Health & Fitness</SelectItem>
                        <SelectItem value="education">Education</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </>
                    ) : (
                      <>
                        <SelectItem value="salary">Salary</SelectItem>
                        <SelectItem value="freelance">Freelance</SelectItem>
                        <SelectItem value="investment">Investment</SelectItem>
                        <SelectItem value="gift">Gift</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Date */}
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Add any notes about this transaction..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                />
              </div>

              {/* Buttons */}
              <div className="flex gap-4">
                <Button type="submit" className="flex-1">
                  {transactionId ? "Save Changes" : "Add Transaction"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/transactions")}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default AddTransaction;

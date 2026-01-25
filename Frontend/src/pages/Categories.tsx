import { useState, useEffect } from "react";
import axios from "axios";
import { getAuthHeaders } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Layout/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tag, Plus, Edit2, Trash2 } from "lucide-react";
import { toast } from "sonner";

const Categories = () => {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryType, setNewCategoryType] = useState<"income" | "expense">("expense");
  const [newCategoryColor, setNewCategoryColor] = useState("#000000");

  const { user } = useAuth();

  // Fetch categories from backend
  const fetchCategories = async () => {
    try {
      if (!user) return;
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/categories/${user._id}`,
        { headers: getAuthHeaders() }
      );
      setCategories(res.data);
    } catch (error: any) {
      console.error(error);
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Delete category
  const handleDelete = async (id: string) => {
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/categories/${id}`, {
        headers: getAuthHeaders(),
      });
      setCategories(prev => prev.filter(c => c._id !== id && c.id !== id));
      toast.success("Category deleted successfully!");
    } catch (error: any) {
      console.error(error);
      const serverMsg = error?.response?.data?.error || error?.response?.data?.message || error.message;
      toast.error(serverMsg || "Failed to delete category");
    }
  };

  // Add new category
  const handleAddCategory = async () => {
    if (!newCategoryName) {
      toast.error("Category name is required");
      return;
    }
    try {
      if (!user) {
        toast.error("You must be logged in to add a category");
        return;
      }

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/categories`,
        {
          name: newCategoryName,
          type: newCategoryType,
          color: newCategoryColor,
          userId: user._id,
        },
        { headers: { "Content-Type": "application/json", ...getAuthHeaders() } }
      );
      setCategories([...categories, res.data]);
      setIsDialogOpen(false);
      setNewCategoryName("");
      setNewCategoryType("expense");
      setNewCategoryColor("#000000");
      toast.success("Category added successfully!");
    } catch (error: any) {
      console.error(error);
      toast.error("Failed to add category");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading categories...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Categories</h1>
            <p className="text-muted-foreground">Manage your income and expense categories</p>
          </div>
          <Button className="mt-4 md:mt-0 gap-2" onClick={() => setIsDialogOpen(true)}>
            <Plus className="w-4 h-4" />
            New Category
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="shadow-soft">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Categories</p>
                  <p className="text-3xl font-bold mt-1">{categories.length}</p>
                </div>
                <div className="bg-gradient-primary p-3 rounded-lg">
                  <Tag className="w-6 h-6 text-primary-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Expense Categories</p>
                  <p className="text-3xl font-bold mt-1 text-destructive">
                    {categories.filter(c => c.type === "expense").length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-soft">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Income Categories</p>
                  <p className="text-3xl font-bold mt-1 text-success">
                    {categories.filter(c => c.type === "income").length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Categories List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Expense Categories */}
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="text-destructive">Expense Categories</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {categories
                .filter(cat => cat.type === "expense")
                .map(category => (
                  <div
                    key={category._id || category.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: category.color + "20" }}
                      >
                        <Tag className="w-5 h-5" style={{ color: category.color }} />
                      </div>
                      <div>
                        <p className="font-medium">{category.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {category.transactionCount} transactions
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon">
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(category._id || category.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
            </CardContent>
          </Card>

          {/* Income Categories */}
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="text-success">Income Categories</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {categories
                .filter(cat => cat.type === "income")
                .map(category => (
                  <div
                    key={category._id || category.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: category.color + "20" }}
                      >
                        <Tag className="w-5 h-5" style={{ color: category.color }} />
                      </div>
                      <div>
                        <p className="font-medium">{category.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {category.transactionCount} transactions
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon">
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(category._id || category.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Add Category Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Add New Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Category Name"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
            />
            <div className="flex items-center gap-4">
              <select
                className="border p-2 rounded w-full"
                value={newCategoryType}
                onChange={(e) => setNewCategoryType(e.target.value as "income" | "expense")}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
              <input
                type="color"
                value={newCategoryColor}
                onChange={(e) => setNewCategoryColor(e.target.value)}
                className="w-12 h-12 p-0 border-0"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleAddCategory}>Add Category</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Categories;

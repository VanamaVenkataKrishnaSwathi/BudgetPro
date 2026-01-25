import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Layout/Navbar";
import StatCard from "@/components/Dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DollarSign, TrendingUp, TrendingDown, PiggyBank, Plus, ArrowRight } from "lucide-react";
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useAuth } from "@/contexts/AuthContext";

const Dashboard = () => {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  const [monthlyData, setMonthlyData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);

  useEffect(() => {
    if (!isLoading && !user) {
      navigate("/auth");
    }
  }, [user, isLoading, navigate]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user) return;

      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/dashboard/${user._id}`);
        if (!res.ok) throw new Error("Failed to fetch dashboard data");
        const data = await res.json();

        setMonthlyData(data.monthlyData || []);
        setCategoryData(data.categoryData || []);
        setRecentTransactions(data.recentTransactions || []);
      } catch (error) {
        console.error("Dashboard fetch error:", error);
      }
    };

    fetchDashboardData();
  }, [user]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8 animate-fade-in">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            Welcome back, <span className="text-[#1a56db]">{user.name}</span>! 👋
          </h1>
          <p className="text-muted-foreground text-lg">Here's your financial overview for this month</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Income"
            value={`$${monthlyData.reduce((sum, m) => sum + (m.income || 0), 0)}`}
            icon={DollarSign}
            trend={{ value: "12%", isPositive: true }}
            gradient="bg-gradient-success"
          />
          <StatCard
            title="Total Expenses"
            value={`$${monthlyData.reduce((sum, m) => sum + (m.expenses || 0), 0)}`}
            icon={TrendingDown}
            trend={{ value: "8%", isPositive: false }}
            gradient="bg-gradient-primary"
          />
          <StatCard
            title="Savings"
            value={`$${monthlyData.reduce((sum, m) => sum + ((m.income || 0) - (m.expenses || 0)), 0)}`}
            icon={PiggyBank}
            trend={{ value: "15%", isPositive: true }}
            gradient="bg-gradient-to-br from-accent to-accent/80"
          />
          <StatCard
            title="Monthly Growth"
            value="+$340"
            icon={TrendingUp}
            trend={{ value: "22%", isPositive: true }}
            gradient="bg-gradient-to-br from-secondary to-secondary/80"
          />
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 animate-fade-in">
          <Button onClick={() => navigate("/add-transaction")} className="h-auto py-6 gap-3 hover:scale-105 transition-transform">
            <Plus className="w-5 h-5" />
            <div className="text-left">
              <div className="font-semibold">Add Transaction</div>
              <div className="text-xs opacity-80">Record income or expense</div>
            </div>
          </Button>
          <Button variant="outline" onClick={() => navigate("/goals")} className="h-auto py-6 gap-3 hover:scale-105 transition-transform">
            <PiggyBank className="w-5 h-5" />
            <div className="text-left">
              <div className="font-semibold">Set Budget Goal</div>
              <div className="text-xs opacity-80">Track savings targets</div>
            </div>
          </Button>
          <Button variant="outline" onClick={() => navigate("/reports")} className="h-auto py-6 gap-3 hover:scale-105 transition-transform">
            <TrendingUp className="w-5 h-5" />
            <div className="text-left">
              <div className="font-semibold">View Reports</div>
              <div className="text-xs opacity-80">Analyze spending patterns</div>
            </div>
          </Button>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Income vs Expenses Chart */}
          <Card className="shadow-soft hover:shadow-hover transition-all duration-300 animate-fade-in">
            <CardHeader>
              <CardTitle>Income vs Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="income" stroke="hsl(var(--secondary))" strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="expenses" stroke="hsl(var(--destructive))" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Spending by Category */}
          <Card className="shadow-soft hover:shadow-hover transition-all duration-300 animate-fade-in">
            <CardHeader>
              <CardTitle>Spending by Category</CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="hsl(var(--primary))"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions */}
        <Card className="shadow-soft hover:shadow-hover transition-all duration-300 animate-fade-in">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Transactions</CardTitle>
            <Button variant="ghost" onClick={() => navigate("/transactions")} className="gap-2">
              View All <ArrowRight className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentTransactions.map((transaction, index) => (
                <div
                  key={transaction._id || index}
                  className="flex items-center justify-between p-4 rounded-lg bg-gradient-card hover:shadow-soft transition-all duration-300 animate-fade-in"
                >
                  <div className="flex-1">
                    <p className="font-medium">{transaction.description}</p>
                    <p className="text-sm text-muted-foreground">{transaction.category} • {new Date(transaction.date).toLocaleDateString()}</p>
                  </div>
                  <p className={`text-lg font-bold ${transaction.amount > 0 ? 'text-success' : 'text-destructive'}`}>
                    {transaction.amount > 0 ? '+' : ''}${Math.abs(transaction.amount).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Dashboard;

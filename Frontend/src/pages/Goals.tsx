import Navbar from "@/components/Layout/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Plus, Target, TrendingUp, AlertCircle, Trash2, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { getAuthHeaders } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Goal {
  _id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  category: string;
  user: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

type GoalStatus = 'on-track' | 'at-risk' | 'exceeded' | 'completed';

const getGoalStatus = (goal: Goal): GoalStatus => {
  if (goal.status === 'completed') return 'completed';
  const progress = (goal.currentAmount / goal.targetAmount) * 100;
  const today = new Date();
  const deadline = new Date(goal.targetDate);
  const timeLeft = deadline.getTime() - today.getTime();
  const daysLeft = Math.ceil(timeLeft / (1000 * 60 * 60 * 24));

  if (goal.currentAmount >= goal.targetAmount) return 'exceeded';
  if (daysLeft < 30 && progress < 80) return 'at-risk';
  return 'on-track';
};

const getStatusColor = (status: GoalStatus): string => {
  switch (status) {
    case 'completed':
      return 'bg-emerald-600 text-white dark:bg-emerald-700';
    case 'exceeded':
      return 'bg-success text-success-foreground';
    case 'at-risk':
      return 'bg-warning text-warning-foreground';
    default:
      return 'bg-primary text-primary-foreground';
  }
};

const getStatusIcon = (status: GoalStatus) => {
  switch (status) {
    case 'completed':
      return <CheckCircle className="w-4 h-4" />;
    case 'exceeded':
      return <TrendingUp className="w-4 h-4" />;
    case 'at-risk':
      return <AlertCircle className="w-4 h-4" />;
    default:
      return <Target className="w-4 h-4" />;
  }
};

const Goals = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [goalToDelete, setGoalToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = (id: string) => {
    setGoalToDelete(id);
    setIsAlertOpen(true);
  };

  const confirmDelete = async () => {
    if (!goalToDelete) return;
    setIsDeleting(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`http://localhost:5000/api/goals/${goalToDelete}`, {
        method: "DELETE",
        headers,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Failed to delete' }));
        throw new Error(err.message || 'Failed to delete goal');
      }
      setGoals((prev) => prev.filter((g) => g._id !== goalToDelete));
      toast.success("Goal deleted");
      setIsAlertOpen(false);
      setGoalToDelete(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete goal");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleComplete = async (id: string) => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`http://localhost:5000/api/goals/${id}/complete`, {
        method: "PUT",
        headers,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Failed to complete goal' }));
        throw new Error(err.message || 'Failed to complete goal');
      }
      const updated = await res.json();
      setGoals((prev) => prev.map((g) => g._id === id ? updated : g));
      toast.success("Goal marked as completed successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to complete goal");
    }
  };

  useEffect(() => {
    const fetchGoals = async () => {
      if (!user) {
        navigate("/auth");
        return;
      }

      try {
        const headers = await getAuthHeaders();
        const response = await fetch("http://localhost:5000/api/goals", {
          headers,
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || "Failed to fetch goals");
        }
        const data = await response.json();
        setGoals(data);
        setError(null);
      } catch (err: any) {
        setError(err.message || "Failed to fetch goals");
        toast.error(err.message || "Failed to fetch goals");
      } finally {
        setLoading(false);
      }
    };

    fetchGoals();
  }, [user, navigate]);

  if (!user) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Financial Goals</h1>
          <Button onClick={() => navigate("/goals/add")}>
            <Plus className="w-4 h-4 mr-2" />
            Add Goal
          </Button>
        </div>

        {loading ? (
          <div>Loading...</div>
        ) : error ? (
          <div className="text-destructive text-center">{error}</div>
        ) : goals.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">No goals set yet.</p>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => navigate("/goals/add")}
              >
                <Plus className="w-4 h-4 mr-2" />
                Set Your First Goal
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {goals.map((goal) => {
              const status = getGoalStatus(goal);
              const progress = (goal.currentAmount / goal.targetAmount) * 100;
              return (
                <Card key={goal._id} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-xl">{goal.title}</CardTitle>
                    <div className="flex items-center gap-3 flex-wrap">
                      {status !== 'completed' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white border-none font-semibold text-xs rounded-md py-1 px-3 h-8 shadow-md transition-all duration-200"
                          onClick={() => handleComplete(goal._id)}
                        >
                          Complete Goal
                        </Button>
                      )}
                      <Badge className={getStatusColor(status)}>
                        {getStatusIcon(status)}
                        <span className="ml-2 capitalize">{status}</span>
                      </Badge>
                      <Button
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => handleDelete(goal._id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <Progress value={progress} className="h-2" />
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          ${goal.currentAmount.toLocaleString()} of ${goal.targetAmount.toLocaleString()}
                        </span>
                        <span className="text-muted-foreground">
                          Target Date: {new Date(goal.targetDate).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
        <AlertDialogContent className="animate-scale-in">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your
              financial goal from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Continue"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Goals;
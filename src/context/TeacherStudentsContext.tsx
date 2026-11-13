import * as React from "react";
import { getTeacherAssignedStudents, type TeacherAssignedStudent } from "@/services/api/teacher";
import { getTeacherSchoolId, getSchoolId } from "@/services/api/client";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";

interface TeacherStudentsContextValue {
  students: TeacherAssignedStudent[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const TeacherStudentsContext = React.createContext<TeacherStudentsContextValue | null>(null);

export function TeacherStudentsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [students, setStudents] = React.useState<TeacherAssignedStudent[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchStudents = React.useCallback(async () => {
    const schoolId = user?.schoolId || getTeacherSchoolId() || getSchoolId();
    if (!schoolId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await getTeacherAssignedStudents(schoolId);
      if (res.data.success) {
        setStudents(res.data.data || []);
      } else {
        const msg = res.data.message || "Failed to fetch assigned students.";
        setError(msg);
        toast({
          title: "Error",
          description: msg,
          variant: "error",
        });
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to fetch assigned students.";
      setError(msg);
      toast({
        title: "Error",
        description: msg,
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  React.useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  return (
    <TeacherStudentsContext.Provider value={{ students, loading, error, refetch: fetchStudents }}>
      {children}
    </TeacherStudentsContext.Provider>
  );
}

export function useTeacherStudents() {
  const ctx = React.useContext(TeacherStudentsContext);
  if (!ctx) {
    throw new Error("useTeacherStudents must be used within TeacherStudentsProvider");
  }
  return ctx;
}

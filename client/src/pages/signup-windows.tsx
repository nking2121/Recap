import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, Clock, Plus, Edit, Trash2, Eye, EyeOff, Users, CalendarDays } from "lucide-react";
import { format, addDays, isAfter, isBefore } from "date-fns";

// Schema for signup window creation/editing
const signupWindowSchema = z.object({
  name: z.string().min(1, "Window name is required"),
  description: z.string().optional(),
  cohortIds: z.array(z.string()).min(1, "At least one cohort must be selected"),
  windowStart: z.string().min(1, "Start date/time is required"),
  windowEnd: z.string().min(1, "End date/time is required"),
  shiftsAvailableFrom: z.string().min(1, "Shifts available from date is required"),
  shiftsAvailableTo: z.string().min(1, "Shifts available to date is required"),
  maxSignupsPerStudent: z.number().min(1, "Must allow at least 1 signup per student"),
  allowModifications: z.boolean(),
  requireApproval: z.boolean(),
  isActive: z.boolean(),
  restrictions: z.string().optional(),
});

type SignupWindowFormData = z.infer<typeof signupWindowSchema>;

export default function SignupWindows() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingWindow, setEditingWindow] = useState<any>(null);
  const [selectedWindow, setSelectedWindow] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<SignupWindowFormData>({
    resolver: zodResolver(signupWindowSchema),
    defaultValues: {
      name: "",
      description: "",
      cohortIds: [],
      windowStart: "",
      windowEnd: "",
      shiftsAvailableFrom: "",
      shiftsAvailableTo: "",
      maxSignupsPerStudent: 3,
      allowModifications: true,
      requireApproval: false,
      isActive: true,
      restrictions: "",
    },
  });

  // Fetch signup windows
  const { data: signupWindows = [], isLoading } = useQuery({
    queryKey: ["/api/signup-windows"],
  });

  // Fetch cohorts for selection
  const { data: cohorts = [] } = useQuery({
    queryKey: ["/api/cohorts"],
  });

  // Create/Update signup window mutation
  const saveWindowMutation = useMutation({
    mutationFn: async (data: SignupWindowFormData) => {
      if (editingWindow) {
        return apiRequest(`/api/signup-windows/${editingWindow.id}`, "PUT", data);
      } else {
        return apiRequest("/api/signup-windows", "POST", data);
      }
    },
    onSuccess: () => {
      toast({
        title: editingWindow ? "Window Updated" : "Window Created",
        description: editingWindow 
          ? "Signup window has been updated successfully."
          : "New signup window has been created successfully.",
      });
      setIsCreateDialogOpen(false);
      setEditingWindow(null);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/signup-windows"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save signup window",
        variant: "destructive",
      });
    },
  });

  // Delete signup window mutation
  const deleteWindowMutation = useMutation({
    mutationFn: async (windowId: string) => {
      return apiRequest(`/api/signup-windows/${windowId}`, "DELETE");
    },
    onSuccess: () => {
      toast({
        title: "Window Deleted",
        description: "Signup window has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/signup-windows"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete signup window",
        variant: "destructive",
      });
    },
  });

  // Toggle window active status
  const toggleWindowMutation = useMutation({
    mutationFn: async ({ windowId, isActive }: { windowId: string; isActive: boolean }) => {
      return apiRequest(`/api/signup-windows/${windowId}/toggle`, "PATCH", { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/signup-windows"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update window status",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SignupWindowFormData) => {
    // Validate that window end is after start
    if (new Date(data.windowEnd) <= new Date(data.windowStart)) {
      toast({
        title: "Invalid Date Range",
        description: "Window end must be after window start.",
        variant: "destructive",
      });
      return;
    }

    // Validate that shifts available to is after from
    if (new Date(data.shiftsAvailableTo) <= new Date(data.shiftsAvailableFrom)) {
      toast({
        title: "Invalid Shift Date Range", 
        description: "Shifts available to date must be after from date.",
        variant: "destructive",
      });
      return;
    }

    saveWindowMutation.mutate(data);
  };

  const openEditDialog = (window: any) => {
    setEditingWindow(window);
    form.reset({
      name: window.name,
      description: window.description || "",
      cohortIds: window.cohortIds || [],
      windowStart: format(new Date(window.windowStart), "yyyy-MM-dd'T'HH:mm"),
      windowEnd: format(new Date(window.windowEnd), "yyyy-MM-dd'T'HH:mm"),
      shiftsAvailableFrom: format(new Date(window.shiftsAvailableFrom), "yyyy-MM-dd"),
      shiftsAvailableTo: format(new Date(window.shiftsAvailableTo), "yyyy-MM-dd"),
      maxSignupsPerStudent: window.maxSignupsPerStudent || 3,
      allowModifications: window.allowModifications ?? true,
      requireApproval: window.requireApproval ?? false,
      isActive: window.isActive ?? true,
      restrictions: window.restrictions || "",
    });
    setIsCreateDialogOpen(true);
  };

  const closeDialog = () => {
    setIsCreateDialogOpen(false);
    setEditingWindow(null);
    form.reset();
  };

  const getWindowStatus = (window: any) => {
    const now = new Date();
    const start = new Date(window.windowStart);
    const end = new Date(window.windowEnd);
    
    if (!window.isActive) return { status: "inactive", color: "bg-gray-100 text-gray-700" };
    if (isBefore(now, start)) return { status: "upcoming", color: "bg-blue-100 text-blue-700" };
    if (isAfter(now, end)) return { status: "expired", color: "bg-red-100 text-red-700" };
    return { status: "active", color: "bg-green-100 text-green-700" };
  };

  // Mock data for demonstration
  const mockSignupWindows = [
    {
      id: "window-1",
      name: "Fall 2024 Clinical Signup",
      description: "Primary signup window for fall clinical rotations",
      cohortIds: ["cohort-1", "cohort-2"],
      cohortNames: ["Paramedic 2024-P1", "EMT 2024-E2"],
      windowStart: new Date("2024-08-15T09:00:00"),
      windowEnd: new Date("2024-08-22T17:00:00"),
      shiftsAvailableFrom: new Date("2024-09-01"),
      shiftsAvailableTo: new Date("2024-12-15"),
      maxSignupsPerStudent: 3,
      allowModifications: true,
      requireApproval: false,
      isActive: true,
      totalSignups: 47,
      restrictions: "Students must have completed Basic Life Support certification"
    },
    {
      id: "window-2", 
      name: "Emergency Makeup Window",
      description: "For students who missed the main signup period",
      cohortIds: ["cohort-1"],
      cohortNames: ["Paramedic 2024-P1"],
      windowStart: new Date("2024-08-23T09:00:00"),
      windowEnd: new Date("2024-08-25T17:00:00"),
      shiftsAvailableFrom: new Date("2024-09-01"),
      shiftsAvailableTo: new Date("2024-10-31"),
      maxSignupsPerStudent: 2,
      allowModifications: false,
      requireApproval: true,
      isActive: true,
      totalSignups: 8,
      restrictions: "Requires instructor approval and valid reason for missing main window"
    }
  ];

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-blue-600" />
            Student Signup Windows
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage when students can sign up for shifts and clinical rotations
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Create Signup Window
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingWindow ? "Edit Signup Window" : "Create New Signup Window"}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Window Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Fall 2024 Clinical Signup" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="maxSignupsPerStudent"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Signups Per Student *</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="1" 
                            {...field} 
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Describe the purpose of this signup window..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Cohort Selection */}
                <FormField
                  control={form.control}
                  name="cohortIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Eligible Cohorts *</FormLabel>
                      <Select onValueChange={(value) => {
                        const current = field.value || [];
                        if (!current.includes(value)) {
                          field.onChange([...current, value]);
                        }
                      }}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select cohorts..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {cohorts.map((cohort: any) => (
                            <SelectItem key={cohort.id} value={cohort.id}>
                              {cohort.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {(field.value || []).map((cohortId: string) => {
                          const cohort = cohorts.find((c: any) => c.id === cohortId);
                          return (
                            <Badge key={cohortId} variant="secondary" className="flex items-center gap-1">
                              {cohort?.name || cohortId}
                              <button
                                type="button"
                                onClick={() => {
                                  field.onChange(field.value.filter((id: string) => id !== cohortId));
                                }}
                                className="ml-1 hover:bg-gray-200 rounded-full p-0.5"
                              >
                                ×
                              </button>
                            </Badge>
                          );
                        })}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Signup Window Period */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="windowStart"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Signup Window Start *</FormLabel>
                        <FormControl>
                          <Input type="datetime-local" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="windowEnd"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Signup Window End *</FormLabel>
                        <FormControl>
                          <Input type="datetime-local" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Available Shifts Period */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="shiftsAvailableFrom"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Shifts Available From *</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="shiftsAvailableTo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Shifts Available To *</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Settings */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <FormLabel>Allow Modifications</FormLabel>
                      <p className="text-sm text-gray-500">Students can modify their signups after submission</p>
                    </div>
                    <FormField
                      control={form.control}
                      name="allowModifications"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <FormLabel>Require Approval</FormLabel>
                      <p className="text-sm text-gray-500">Signups require administrator approval</p>
                    </div>
                    <FormField
                      control={form.control}
                      name="requireApproval"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <FormLabel>Active</FormLabel>
                      <p className="text-sm text-gray-500">Window is currently available for signups</p>
                    </div>
                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Restrictions */}
                <FormField
                  control={form.control}
                  name="restrictions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Eligibility Restrictions</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="e.g., Students must have completed BLS certification..." 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Action Buttons */}
                <div className="flex justify-end gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={closeDialog}>
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={saveWindowMutation.isPending}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {saveWindowMutation.isPending ? "Saving..." : editingWindow ? "Update Window" : "Create Window"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Signup Windows Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Signup Windows
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Window Name</TableHead>
                  <TableHead>Eligible Cohorts</TableHead>
                  <TableHead>Signup Period</TableHead>
                  <TableHead>Shift Period</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Signups</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockSignupWindows.map((window) => {
                  const statusInfo = getWindowStatus(window);
                  return (
                    <TableRow key={window.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{window.name}</div>
                          {window.description && (
                            <div className="text-sm text-gray-500">{window.description}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {window.cohortNames.map((name, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {name}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{format(window.windowStart, "MMM dd, yyyy")}</div>
                          <div className="text-gray-500">
                            {format(window.windowStart, "h:mm a")} - {format(window.windowEnd, "h:mm a")}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{format(window.shiftsAvailableFrom, "MMM dd")}</div>
                          <div className="text-gray-500">to {format(window.shiftsAvailableTo, "MMM dd, yyyy")}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusInfo.color}>
                          {statusInfo.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div className="font-medium">{window.totalSignups}</div>
                          <div className="text-gray-500">total signups</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => 
                              toggleWindowMutation.mutate({ 
                                windowId: window.id, 
                                isActive: !window.isActive 
                              })
                            }
                          >
                            {window.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(window)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this signup window?")) {
                                deleteWindowMutation.mutate(window.id);
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
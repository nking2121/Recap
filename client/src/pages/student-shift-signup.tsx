import { useState } from "react";
import { MonthCalendar } from "@/components/calendar/month-calendar";
import { ColorPage } from "@/components/layout/color-page";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Users,
  Filter,
  Search,
  CheckCircle,
  UserPlus,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, getDay } from "date-fns";

export default function StudentShiftSignup() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedShift, setSelectedShift] = useState<any>(null);
  const [siteFilter, setSiteFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current student ID (in real app, this would come from auth)
  const studentId = "current-student-id";

  // Fetch available shifts
  const { data: shifts = [], isLoading } = useQuery({
    queryKey: ["/api/shifts/available"]
  });

  // Sign up for shift mutation
  const signupMutation = useMutation({
    mutationFn: async ({ shiftId }: { shiftId: string }) => {
      return apiRequest("POST", `/api/shifts/${shiftId}/signup`, { studentId });
    },
    onSuccess: () => {
      toast({
        title: "Successfully Signed Up!",
        description: "You have been registered for this shift.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/available"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts/student", studentId] });
      setSelectedShift(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Signup Failed",
        description: error.message || "Failed to sign up for shift. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Get calendar days for current month
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = new Date(monthStart);
  calendarStart.setDate(calendarStart.getDate() - getDay(monthStart));
  const calendarEnd = new Date(monthEnd);
  calendarEnd.setDate(calendarEnd.getDate() + (6 - getDay(monthEnd)));
  const monthDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  // Filter shifts
  const filteredShifts = shifts.filter((shift: any) => {
    if (siteFilter !== "all" && shift.location !== siteFilter) return false;
    if (searchTerm && !shift.title.toLowerCase().includes(searchTerm.toLowerCase()) && 
        !shift.location.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  // Get shifts for a specific day
  const getShiftsForDay = (day: Date) => {
    return filteredShifts.filter((shift: any) => isSameDay(shift.date, day));
  };

  // Get unique sites for filter
  const sites = Array.from(new Set(shifts.map((shift: any) => shift.location))).filter(Boolean);

  // Check if shift has available slots
  const hasAvailableSlots = (shift: any) => {
    return (shift.scheduledStudents?.length || 0) < shift.studentSlots;
  };

  // Check if current student is already signed up
  const isStudentSignedUp = (shift: any) => {
    return shift.scheduledStudents?.some((student: any) => student.id === studentId);
  };

  // Signed up, open, or full, the same for every site
  const getShiftColorClasses = (shift: any) => {
    if (isStudentSignedUp(shift)) return "bg-navy-800 text-white border-navy-800";
    if (hasAvailableSlots(shift)) return "bg-white text-navy-900 border-navy-400";
    return "bg-slate-100 text-slate-500 border-slate-200";
  };

  return (
    <ColorPage dashboard title="Find Shifts" description="Browse and sign up for available clinical shifts">
      {/* Filters and Legend */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search shifts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-64"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={siteFilter} onValueChange={setSiteFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by site" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sites</SelectItem>
                    {sites.map((site) => (
                      <SelectItem key={site} value={site}>
                        {site}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {/* What each look means */}
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <div className="flex items-center gap-1.5"><div className="h-3 w-3 rounded border border-navy-400 bg-white" />Open</div>
              <div className="flex items-center gap-1.5"><div className="h-3 w-3 rounded border border-slate-200 bg-slate-100" />Full</div>
              <div className="flex items-center gap-1.5"><div className="h-3 w-3 rounded bg-navy-800" />Signed up</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <MonthCalendar
        month={currentDate}
        onMonthChange={setCurrentDate}
        extra={isLoading ? "Loading available shifts..." : undefined}
        renderDay={day => {
          const shiftsForDay = getShiftsForDay(day);
          return (
                  <div className="space-y-1">
                    {shiftsForDay.map((shift: any) => {
                      const hasSlots = hasAvailableSlots(shift);
                      const isSignedUp = isStudentSignedUp(shift);
                      
                      return (
                        <div
                          key={shift.id}
                          className={`text-xs p-1 rounded cursor-pointer hover:shadow-sm transition-shadow border ${getShiftColorClasses(shift)}`}
                          onClick={() => setSelectedShift(shift)}
                        >
                          <div className="font-medium truncate">{shift.title}</div>
                          <div className="text-[10px] truncate opacity-80">{shift.location}</div>
                          <div className="flex items-center space-x-1 text-[10px]">
                            <Clock className="w-3 h-3" />
                            <span>{shift.startTime}-{shift.endTime}</span>
                          </div>
                          <div className="flex items-center space-x-1 text-[10px]">
                            <Users className="w-3 h-3" />
                            <span>{shift.scheduledStudents?.length || 0}/{shift.studentSlots}</span>
                          </div>
                          {isSignedUp && (
                            <div className="flex items-center space-x-1 text-[10px] font-semibold">
                              <CheckCircle className="w-3 h-3" />
                              <span>Signed up</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
          );
        }}
      />

      {/* Shift Detail Modal */}
      {selectedShift && (
        <Dialog open={!!selectedShift} onOpenChange={() => setSelectedShift(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                {selectedShift.title}
              </DialogTitle>
              <DialogDescription>
                {format(selectedShift.date, "EEEE, MMMM d, yyyy")}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Time</Label>
                  <div className="flex items-center mt-1">
                    <Clock className="w-4 h-4 mr-2 text-gray-400" />
                    <span className="text-sm">{selectedShift.startTime} - {selectedShift.endTime}</span>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Availability</Label>
                  <div className="mt-1">
                    <Badge variant={hasAvailableSlots(selectedShift) ? "default" : "secondary"}>
                      {selectedShift.scheduledStudents?.length || 0}/{selectedShift.studentSlots} slots filled
                    </Badge>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-600">Location</Label>
                <div className="flex items-center mt-1">
                  <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                  <span className="text-sm">{selectedShift.location}</span>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-600">Preceptor</Label>
                <div className="flex items-center mt-1">
                  <User className="w-4 h-4 mr-2 text-gray-400" />
                  <span className="text-sm">{selectedShift.preceptor}</span>
                </div>
              </div>

              {selectedShift.skills && (
                <div>
                  <Label className="text-sm font-medium text-gray-600">Skills Focus</Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedShift.skills.map((skill: string, index: number) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedShift.notes && (
                <div>
                  <Label className="text-sm font-medium text-gray-600">Notes</Label>
                  <p className="text-sm text-gray-700 mt-1">{selectedShift.notes}</p>
                </div>
              )}

              {selectedShift.requirements && (
                <div>
                  <Label className="text-sm font-medium text-gray-600">Requirements</Label>
                  <ul className="text-sm text-gray-700 mt-1 list-disc list-inside">
                    {selectedShift.requirements.map((req: string, index: number) => (
                      <li key={index}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex gap-2 pt-4">
                {isStudentSignedUp(selectedShift) ? (
                  <Badge variant="default" className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    You are enrolled in this shift
                  </Badge>
                ) : hasAvailableSlots(selectedShift) ? (
                  <Button 
                    onClick={() => signupMutation.mutate({ shiftId: selectedShift.id })}
                    disabled={signupMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    {signupMutation.isPending ? "Signing up..." : "Sign Up for Shift"}
                  </Button>
                ) : (
                  <Badge variant="secondary">Shift is full</Badge>
                )}
                <Button variant="outline" onClick={() => setSelectedShift(null)}>
                  Close
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </ColorPage>
  );
}

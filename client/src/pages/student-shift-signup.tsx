import { useState } from "react";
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

  // Determine if shift is at EMS site vs Hospital site
  const isEMSSite = (shift: any) => {
    // First check if title indicates EMS vs ER/Hospital
    if (shift.title && shift.title.toLowerCase().includes('ems')) {
      return true;
    }
    if (shift.title && (shift.title.toLowerCase().includes('er') || shift.title.toLowerCase().includes('icu'))) {
      return false;
    }
    
    // Fallback to location-based detection for our sample data
    const location = shift.location || '';
    const emsKeywords = ['AMR', 'Fire Department', 'EMS', 'Ambulance Service', 'Station'];
    return emsKeywords.some(keyword => location.includes(keyword));
  };

  // Get color classes based on site type and status
  const getShiftColorClasses = (shift: any) => {
    const isSignedUp = isStudentSignedUp(shift);
    const hasSlots = hasAvailableSlots(shift);
    const isEMS = isEMSSite(shift);

    if (isSignedUp) {
      return isEMS 
        ? "bg-green-100 text-green-800 border-green-200" 
        : "bg-emerald-100 text-emerald-800 border-emerald-200";
    }
    
    if (hasSlots) {
      return isEMS 
        ? "bg-orange-100 text-orange-800 border-orange-200" 
        : "bg-slate-100 text-navy-900 border-slate-200";
    }
    
    return "bg-gray-100 text-gray-600 border-gray-200";
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Find Shifts</h1>
          <p className="text-muted-foreground">Browse and sign up for available clinical shifts</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentDate(subMonths(currentDate, 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentDate(new Date())}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentDate(addMonths(currentDate, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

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
            
            {/* Color Legend */}
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-orange-200 border border-orange-300"></div>
                <span>EMS Sites</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-slate-200 border border-slate-300"></div>
                <span>Hospitals</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-green-200 border border-green-300"></div>
                <span>Enrolled</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Current Month Display */}
      <div className="text-center">
        <h2 className="text-2xl font-semibold">{format(currentDate, "MMMM yyyy")}</h2>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-lg border overflow-hidden">
        {/* Week Headers */}
        <div className="grid grid-cols-7 border-b bg-gray-50">
          {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day) => (
            <div key={day} className="p-3 text-center font-medium text-gray-700 border-r last:border-r-0">
              {day.slice(0, 3)}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7">
          {isLoading ? (
            <div className="col-span-7 p-8 text-center text-gray-500">
              Loading available shifts...
            </div>
          ) : (
            monthDays.map((day, index) => {
              const shiftsForDay = getShiftsForDay(day);
              const isCurrentDay = isToday(day);
              const isInCurrentMonth = day.getMonth() === currentDate.getMonth();

              return (
                <div
                  key={index}
                  className={`min-h-[120px] p-2 border-r border-b last:border-r-0 ${
                    !isInCurrentMonth ? "bg-gray-50 text-gray-400" : "bg-white"
                  } ${isCurrentDay ? "bg-slate-50" : ""}`}
                >
                  <div className={`text-sm font-medium mb-2 ${isCurrentDay ? "text-navy-800" : ""}`}>
                    {day.getDate()}
                  </div>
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
                          <div className="font-medium truncate">{shift.location}</div>
                          <div className="text-[10px] truncate opacity-80">{shift.title}</div>
                          <div className="flex items-center space-x-1 text-[10px]">
                            <Clock className="w-3 h-3" />
                            <span>{shift.startTime}-{shift.endTime}</span>
                          </div>
                          <div className="flex items-center space-x-1 text-[10px]">
                            <Users className="w-3 h-3" />
                            <span>{shift.scheduledStudents?.length || 0}/{shift.studentSlots}</span>
                          </div>
                          {isSignedUp && (
                            <div className="flex items-center space-x-1 text-[10px] text-green-600">
                              <CheckCircle className="w-3 h-3" />
                              <span>Enrolled</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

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
    </div>
  );
}
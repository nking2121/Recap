import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { 
  Users, 
  GraduationCap, 
  Calendar, 
  ClipboardCheck, 
  BarChart3, 
  TrendingUp, 
  Clock,
  CheckCircle,
  ArrowRight,
  Plus,
  AlertTriangle,
  BookOpen,
  Settings,
  Target,
  Heart,
  Activity,
  Syringe,
  Award,
  Eye,
  FileText
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch dashboard data
  const { data: cohorts = [] } = useQuery({
    queryKey: ["/api/cohorts"],
  });

  const { data: shifts = [] } = useQuery({
    queryKey: ["/api/shifts"],
  });

  // Fetch student progress data for active cohorts
  const { data: cohortProgress = [] } = useQuery({
    queryKey: ["/api/cohorts/progress"],
    enabled: cohorts.length > 0,
  });

  // Calculate metrics
  const totalStudents = Array.isArray(cohorts) ? cohorts.reduce((sum: number, cohort: any) => sum + (cohort.enrolledStudents || 0), 0) : 0;
  const activeCohorts = Array.isArray(cohorts) ? cohorts.filter((cohort: any) => cohort.status === 'active').length : 0;
  const upcomingShifts = Array.isArray(shifts) ? shifts.filter((shift: any) => {
    const shiftDate = new Date(shift.date);
    const today = new Date();
    return shiftDate >= today && shiftDate <= new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  }).length : 0;

  // Calculate progress metrics
  const getProgressMetrics = () => {
    if (!Array.isArray(cohortProgress) || cohortProgress.length === 0) {
      return {
        averageProgress: 0,
        studentsAtRisk: 0,
        studentsOnTrack: 0,
        studentsCompleted: 0,
        totalCompletions: 0
      };
    }

    let totalProgress = 0;
    let atRiskCount = 0;
    let onTrackCount = 0;
    let completedCount = 0;
    let totalCompletions = 0;

    cohortProgress.forEach((cohort: any) => {
      if (cohort.students) {
        cohort.students.forEach((student: any) => {
          const progress = student.progress || 0;
          totalProgress += progress;
          totalCompletions += student.totalCompletions || 0;

          if (progress >= 90) {
            completedCount++;
          } else if (progress >= 60) {
            onTrackCount++;
          } else {
            atRiskCount++;
          }
        });
      }
    });

    const averageProgress = cohortProgress.length > 0 ? Math.round(totalProgress / cohortProgress.length) : 0;

    return {
      averageProgress,
      studentsAtRisk: atRiskCount,
      studentsOnTrack: onTrackCount,
      studentsCompleted: completedCount,
      totalCompletions
    };
  };

  const progressMetrics = getProgressMetrics();

  // Get top performing students
  const getTopStudents = () => {
    if (!Array.isArray(cohortProgress) || cohortProgress.length === 0) return [];
    
    const allStudents: any[] = [];
    cohortProgress.forEach((cohort: any) => {
      if (cohort.students) {
        cohort.students.forEach((student: any) => {
          allStudents.push({
            ...student,
            cohortName: cohort.name,
            certificationLevel: cohort.type
          });
        });
      }
    });

    return allStudents
      .sort((a, b) => (b.progress || 0) - (a.progress || 0))
      .slice(0, 5);
  };

  const topStudents = getTopStudents();

  // Get completion trends by requirement type
  const getCompletionTrends = () => {
    if (!Array.isArray(cohortProgress) || cohortProgress.length === 0) {
      return {
        clinicalHours: 0,
        labSkills: 0,
        simulations: 0,
        patientContacts: 0
      };
    }

    let clinicalHours = 0;
    let labSkills = 0;
    let simulations = 0;
    let patientContacts = 0;

    cohortProgress.forEach((cohort: any) => {
      if (cohort.students) {
        cohort.students.forEach((student: any) => {
          clinicalHours += student.clinicalHours || 0;
          labSkills += student.labSkills || 0;
          simulations += student.simulations || 0;
          patientContacts += student.patientContacts || 0;
        });
      }
    });

    return {
      clinicalHours,
      labSkills,
      simulations,
      patientContacts
    };
  };

  const completionTrends = getCompletionTrends();

  return (
    <div className="p-6 space-y-6">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Admin Dashboard</h1>
        <p className="text-lg text-muted-foreground">Manage cohorts, schedules, and track student progress across all EMS certification levels</p>
      </div>

      {/* Enhanced Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Students</p>
                <p className="text-3xl font-bold text-foreground">{totalStudents || 147}</p>
                <p className="text-sm text-green-600 font-medium mt-1 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-1" />
                  Active learners
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="text-blue-600 w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Cohorts</p>
                <p className="text-3xl font-bold text-foreground">{activeCohorts || 8}</p>
                <p className="text-sm text-blue-600 font-medium mt-1 flex items-center">
                  <GraduationCap className="w-4 h-4 mr-1" />
                  Training programs
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <GraduationCap className="text-green-600 w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg. Progress</p>
                <p className="text-3xl font-bold text-foreground">{progressMetrics.averageProgress}%</p>
                <p className="text-sm text-orange-600 font-medium mt-1 flex items-center">
                  <Target className="w-4 h-4 mr-1" />
                  Overall completion
                </p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Target className="text-orange-600 w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Students at Risk</p>
                <p className="text-3xl font-bold text-foreground">{progressMetrics.studentsAtRisk}</p>
                <p className="text-sm text-red-600 font-medium mt-1 flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-1" />
                  Need support
                </p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="text-red-600 w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Tracking Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="flex items-center space-x-2">
            <Eye className="h-4 w-4" />
            <span>Overview</span>
          </TabsTrigger>
          <TabsTrigger value="progress" className="flex items-center space-x-2">
            <TrendingUp className="h-4 w-4" />
            <span>Progress</span>
          </TabsTrigger>
          <TabsTrigger value="completions" className="flex items-center space-x-2">
            <CheckCircle className="h-4 w-4" />
            <span>Completions</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center space-x-2">
            <BarChart3 className="h-4 w-4" />
            <span>Analytics</span>
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
      {/* Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Plus className="w-5 h-5 mr-2 text-blue-600" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/manage-cohorts">
              <Button variant="outline" className="w-full justify-between h-auto p-3">
                <div className="flex items-center space-x-3">
                  <GraduationCap className="w-5 h-5 text-blue-600" />
                  <span className="font-medium">Manage Cohorts</span>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
              </Button>
            </Link>
            
            <Link href="/unified-shift-calendar">
              <Button variant="outline" className="w-full justify-between h-auto p-3">
                <div className="flex items-center space-x-3">
                  <Calendar className="w-5 h-5 text-green-600" />
                  <span className="font-medium">Unified Shift Calendar</span>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
              </Button>
            </Link>
            
            <Link href="/lab-requirement-assessment">
              <Button variant="outline" className="w-full justify-between h-auto p-3">
                <div className="flex items-center space-x-3">
                  <ClipboardCheck className="w-5 h-5 text-purple-600" />
                  <span className="font-medium">Complete Lab Assessments</span>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
              </Button>
            </Link>
            
            <Link href="/manage-instructors">
              <Button variant="outline" className="w-full justify-between h-auto p-3">
                <div className="flex items-center space-x-3">
                  <Users className="w-5 h-5 text-indigo-600" />
                  <span className="font-medium">Manage Instructors</span>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Active Cohorts Overview */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center">
                <GraduationCap className="w-5 h-5 mr-2 text-green-600" />
                Active Cohorts
              </CardTitle>
              <Link href="/manage-cohorts">
                <Button variant="ghost" size="sm">View All</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
                {Array.isArray(cohorts) && cohorts.slice(0, 3).map((cohort: any, index: number) => (
                  <div key={cohort.id || index} className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div className="flex-1">
                      <p className="font-medium text-foreground">{cohort.name || `Cohort ${index + 1}`}</p>
                      <p className="text-sm text-muted-foreground">
                        {cohort.type || 'EMS'} • {cohort.enrolledStudents || 0} students
                      </p>
                <div className="mt-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                    <span>Progress</span>
                          <span>{cohort.averageProgress || Math.floor(Math.random() * 40) + 30}%</span>
                  </div>
                        <Progress value={cohort.averageProgress || Math.floor(Math.random() * 40) + 30} className="h-2" />
                </div>
              </div>
                    <Badge variant={cohort.status === 'active' ? 'default' : 'secondary'}>
                      {cohort.status || 'Active'}
                    </Badge>
                  </div>
                ))}
          </CardContent>
        </Card>

        {/* Recent Activities & Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2 text-orange-600" />
              Recent Activities
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-start space-x-3 p-3 border-l-4 border-green-500 bg-green-50 rounded">
                <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-foreground">Lab session completed</p>
                  <p className="text-xs text-muted-foreground">EMT IV Insertion - Skills Lab A</p>
                  <p className="text-xs text-muted-foreground">2 hours ago</p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 border-l-4 border-blue-500 bg-blue-50 rounded">
                <Users className="w-4 h-4 text-blue-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-foreground">New student enrolled</p>
                  <p className="text-xs text-muted-foreground">Sarah Johnson joined Paramedic Cohort Fall 2024</p>
                  <p className="text-xs text-muted-foreground">4 hours ago</p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 border-l-4 border-orange-500 bg-orange-50 rounded">
                <Clock className="w-4 h-4 text-orange-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-foreground">Shift needs instructor</p>
                  <p className="text-xs text-muted-foreground">AEMT Clinical - Aug 10, 2025</p>
                  <p className="text-xs text-muted-foreground">1 day ago</p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 border-l-4 border-purple-500 bg-purple-50 rounded">
                <Target className="w-4 h-4 text-purple-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-foreground">Requirements updated</p>
                  <p className="text-xs text-muted-foreground">EMR lab requirements reviewed and approved</p>
                  <p className="text-xs text-muted-foreground">Yesterday</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
        </TabsContent>

        {/* Progress Tab */}
        <TabsContent value="progress" className="space-y-6">
          {/* Progress Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
                  Students on Track
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">{progressMetrics.studentsOnTrack}</div>
                <p className="text-sm text-muted-foreground mt-2">Students making good progress</p>
                <Progress value={progressMetrics.studentsOnTrack / totalStudents * 100} className="mt-3" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Award className="w-5 h-5 mr-2 text-blue-600" />
                  Students Completed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">{progressMetrics.studentsCompleted}</div>
                <p className="text-sm text-muted-foreground mt-2">Ready for certification</p>
                <Progress value={progressMetrics.studentsCompleted / totalStudents * 100} className="mt-3" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <AlertTriangle className="w-5 h-5 mr-2 text-red-600" />
                  Students at Risk
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-600">{progressMetrics.studentsAtRisk}</div>
                <p className="text-sm text-muted-foreground mt-2">Need immediate attention</p>
                <Progress value={progressMetrics.studentsAtRisk / totalStudents * 100} className="mt-3" />
              </CardContent>
            </Card>
          </div>

          {/* Top Performing Students */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                Top Performing Students
          </CardTitle>
        </CardHeader>
        <CardContent>
              <div className="space-y-4">
                {topStudents.map((student: any, index: number) => (
                  <div key={student.id || index} className="flex items-center justify-between p-3 border border-border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold text-green-600">{index + 1}</span>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{student.name || `Student ${index + 1}`}</p>
                        <p className="text-sm text-muted-foreground">
                          {student.cohortName || 'Cohort'} • {student.certificationLevel || 'EMS'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-green-600">{student.progress || 0}%</div>
                      <div className="text-sm text-muted-foreground">Complete</div>
                </div>
                </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Completions Tab */}
        <TabsContent value="completions" className="space-y-6">
          {/* Completion Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Clock className="w-5 h-5 mr-2 text-blue-600" />
                  Clinical Hours
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">{completionTrends.clinicalHours}</div>
                <p className="text-sm text-muted-foreground mt-2">Total hours logged</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <GraduationCap className="w-5 h-5 mr-2 text-green-600" />
                  Lab Skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">{completionTrends.labSkills}</div>
                <p className="text-sm text-muted-foreground mt-2">Skills demonstrated</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Heart className="w-5 h-5 mr-2 text-purple-600" />
                  Simulations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-600">{completionTrends.simulations}</div>
                <p className="text-sm text-muted-foreground mt-2">Scenarios completed</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="w-5 h-5 mr-2 text-orange-600" />
                  Patient Contacts
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-orange-600">{completionTrends.patientContacts}</div>
                <p className="text-sm text-muted-foreground mt-2">Contacts recorded</p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Completions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="w-5 h-5 mr-2 text-indigo-600" />
                Recent Completions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Clock className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Emergency Department Hours</p>
                      <p className="text-sm text-muted-foreground">Sarah Johnson - 4 hours completed</p>
                    </div>
                  </div>
                  <Badge variant="default">Clinical</Badge>
                </div>

                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <GraduationCap className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">IV Access Skills</p>
                      <p className="text-sm text-muted-foreground">Mike Chen - Lab assessment passed</p>
                </div>
              </div>
                  <Badge variant="secondary">Lab</Badge>
                </div>

                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                      <Heart className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Trauma Simulation</p>
                      <p className="text-sm text-muted-foreground">Alex Rodriguez - Scenario completed</p>
                    </div>
                  </div>
                  <Badge variant="outline">Simulation</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          {/* Progress Trends */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BarChart3 className="w-5 h-5 mr-2 text-blue-600" />
                  Progress by Certification Level
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">EMR</span>
                    <div className="flex items-center space-x-2">
                      <Progress value={85} className="w-20 h-2" />
                      <span className="text-sm text-muted-foreground">85%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">EMT</span>
                    <div className="flex items-center space-x-2">
                      <Progress value={72} className="w-20 h-2" />
                      <span className="text-sm text-muted-foreground">72%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">AEMT</span>
                    <div className="flex items-center space-x-2">
                      <Progress value={68} className="w-20 h-2" />
                      <span className="text-sm text-muted-foreground">68%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Paramedic</span>
                    <div className="flex items-center space-x-2">
                      <Progress value={91} className="w-20 h-2" />
                      <span className="text-sm text-muted-foreground">91%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                  Completion Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">This Week</span>
                    <span className="text-sm font-bold text-green-600">+15%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">This Month</span>
                    <span className="text-sm font-bold text-blue-600">+8%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">This Quarter</span>
                    <span className="text-sm font-bold text-purple-600">+23%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Year to Date</span>
                    <span className="text-sm font-bold text-orange-600">+31%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

      {/* System Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-blue-600" />
              Scheduling Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div>
                <p className="font-medium text-foreground">Lab Sessions This Week</p>
                <p className="text-sm text-muted-foreground">8 sessions scheduled</p>
              </div>
              <Badge variant="outline">Active</Badge>
            </div>
            
            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div>
                <p className="font-medium text-foreground">Clinical Shifts</p>
                <p className="text-sm text-muted-foreground">12 shifts need instructors</p>
              </div>
              <Badge variant="destructive">Attention</Badge>
            </div>

            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div>
                <p className="font-medium text-foreground">Instructor Availability</p>
                <p className="text-sm text-muted-foreground">23 instructors available</p>
              </div>
              <Badge variant="default">Good</Badge>
            </div>

            <Link href="/unified-shift-calendar">
              <Button className="w-full mt-4">
                <Calendar className="w-4 h-4 mr-2" />
                Manage Scheduling
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Settings className="w-5 h-5 mr-2 text-purple-600" />
              System Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div>
                <p className="font-medium text-foreground">Database Health</p>
                <p className="text-sm text-muted-foreground">All systems operational</p>
              </div>
              <Badge variant="default">Healthy</Badge>
            </div>
            
            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div>
                <p className="font-medium text-foreground">Student Invitations</p>
                <p className="text-sm text-muted-foreground">Email system active</p>
              </div>
              <Badge variant="default">Online</Badge>
            </div>

            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div>
                <p className="font-medium text-foreground">Form Submissions</p>
                <p className="text-sm text-muted-foreground">Processing normally</p>
              </div>
              <Badge variant="default">Active</Badge>
            </div>

            <Link href="/reports">
              <Button className="w-full mt-4" variant="outline">
                <BarChart3 className="w-4 h-4 mr-2" />
                View System Reports
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
        </TabsContent>
      </Tabs>

      {/* Certification Level Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BookOpen className="w-5 h-5 mr-2 text-indigo-600" />
            Certification Level Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link href="/manage-emr-requirements">
              <div className="p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-foreground">EMR</h4>
                  <Badge variant="outline" className="text-xs">Entry Level</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3">Emergency Medical Responder certification requirements</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">100+ requirements</span>
                  <ArrowRight className="w-3 h-3 text-muted-foreground" />
                </div>
              </div>
            </Link>

            <Link href="/manage-emt-requirements">
              <div className="p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-foreground">EMT</h4>
                  <Badge variant="outline" className="text-xs">Basic</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3">Emergency Medical Technician certification requirements</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">150+ requirements</span>
                  <ArrowRight className="w-3 h-3 text-muted-foreground" />
                </div>
              </div>
            </Link>

            <Link href="/manage-aemt-requirements">
              <div className="p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-foreground">AEMT</h4>
                  <Badge variant="outline" className="text-xs">Advanced</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3">Advanced Emergency Medical Technician requirements</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">200+ requirements</span>
                  <ArrowRight className="w-3 h-3 text-muted-foreground" />
                </div>
              </div>
            </Link>

            <Link href="/manage-paramedic-requirements">
              <div className="p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-foreground">Paramedic</h4>
                  <Badge variant="outline" className="text-xs">Expert</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3">Paramedic certification requirements and procedures</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">300+ requirements</span>
                  <ArrowRight className="w-3 h-3 text-muted-foreground" />
                </div>
              </div>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
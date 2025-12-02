import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Progress } from '../ui/progress';
import { Badge } from '../ui/badge';
import { Clock, Users, Target, Activity, TrendingUp } from 'lucide-react';
import { Link } from 'wouter';

interface ProgressOverviewProps {
  data: {
    hours: {
      totalHours: number;
      emergencyDepartmentHours: number;
      icuHours: number;
    };
    patientContacts: {
      totalPatientContacts: number;
      totalPediatricContacts: number;
    };
    labSkills: Record<string, number>;
    labSimulations: Record<string, number>;
    certificationLevel: string;
  };
  isLoading?: boolean;
}

export default function ProgressOverview({ data, isLoading }: ProgressOverviewProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="pb-2">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-2 bg-gray-200 rounded w-full"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const calculateProgressPercentage = (current: number, required: number) => {
    if (required === 0) return 0;
    return Math.min((current / required) * 100, 100);
  };

  const formatHours = (hours: number) => {
    return `${hours.toFixed(1)} hrs`;
  };

  const totalLabSkills = Object.values(data.labSkills).reduce((sum, count) => sum + count, 0);
  const totalSimulations = Object.values(data.labSimulations).reduce((sum, count) => sum + count, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Progress Overview</h2>
          <p className="text-gray-600">
            Your progress toward {data.certificationLevel} certification
          </p>
        </div>
        <Link href="/student-progress">
          <Badge variant="outline" className="cursor-pointer hover:bg-gray-100">
            View Full Progress
          </Badge>
        </Link>
      </div>

      {/* Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Clinical Hours */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Clinical Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatHours(data.hours.totalHours)}</div>
            <Progress 
              value={calculateProgressPercentage(data.hours.totalHours, 200)} 
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {data.hours.totalHours}/200 hours required
            </p>
          </CardContent>
        </Card>

        {/* Patient Contacts */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Patient Contacts</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.patientContacts.totalPatientContacts}</div>
            <Progress 
              value={calculateProgressPercentage(data.patientContacts.totalPatientContacts, 100)} 
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {data.patientContacts.totalPatientContacts}/100 contacts required
            </p>
          </CardContent>
        </Card>

        {/* Lab Skills */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Lab Skills</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalLabSkills}</div>
            <Progress 
              value={calculateProgressPercentage(totalLabSkills, 50)} 
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Skills completed
            </p>
          </CardContent>
        </Card>

        {/* Simulations */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Simulations</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSimulations}</div>
            <Progress 
              value={calculateProgressPercentage(totalSimulations, 30)} 
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Simulations completed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Hours */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Department Hours
            </CardTitle>
            <CardDescription>
              Hours by clinical department
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm">Emergency Department</span>
              <span className="font-medium">{formatHours(data.hours.emergencyDepartmentHours)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">ICU</span>
              <span className="font-medium">{formatHours(data.hours.icuHours)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Pediatric Contacts</span>
              <span className="font-medium">{data.patientContacts.totalPediatricContacts}</span>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Your latest completions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Lab skills completed today</span>
                <Badge variant="secondary">0</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>PCRs submitted this week</span>
                <Badge variant="secondary">0</Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>Shifts completed this month</span>
                <Badge variant="secondary">0</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


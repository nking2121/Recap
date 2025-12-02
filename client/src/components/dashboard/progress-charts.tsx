import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';

interface ProgressChartsProps {
  data: {
    hours: Record<string, number>;
    patientContacts: Record<string, number>;
    pathology: Record<string, number>;
    cardiacSkills: Record<string, number>;
    airwaySkills: Record<string, number>;
    medicationSkills: Record<string, number>;
  };
}

export default function ProgressCharts({ data }: ProgressChartsProps) {
  // Filter out total fields and format data for charts
  const formatChartData = (dataObj: Record<string, number>, excludeKeys: string[] = []) => {
    return Object.entries(dataObj)
      .filter(([key]) => !excludeKeys.includes(key) && !key.includes('total'))
      .map(([key, value]) => ({
        name: key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
        value
      }))
      .filter(item => item.value > 0); // Only show items with values > 0
  };

  const hoursData = formatChartData(data.hours, ['totalHours']);
  const patientData = formatChartData(data.patientContacts, ['totalPatientContacts', 'totalPediatricContacts']);
  const pathologyData = formatChartData(data.pathology, ['otherMedicalContacts']);
  const cardiacData = formatChartData(data.cardiacSkills);
  const airwayData = formatChartData(data.airwaySkills);
  const medicationData = formatChartData(data.medicationSkills);

  // Simple bar chart using CSS (no external dependencies)
  const SimpleBarChart = ({ data, title, color = 'bg-blue-500' }: { 
    data: { name: string; value: number }[], 
    title: string,
    color?: string 
  }) => {
    if (data.length === 0) {
      return (
        <div className="text-center py-8 text-gray-500">
          <p>No data available for {title}</p>
        </div>
      );
    }

    const maxValue = Math.max(...data.map(d => d.value));

    return (
      <div className="space-y-3">
        {data.map((item, index) => (
          <div key={index} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="font-medium">{item.name}</span>
              <span className="text-muted-foreground">{item.value}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className={`${color} h-2 rounded-full transition-all duration-300`}
                style={{ width: `${(item.value / maxValue) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Progress ring chart using CSS
  const ProgressRing = ({ 
    percentage, 
    size = 120, 
    strokeWidth = 8, 
    color = 'text-blue-600' 
  }: { 
    percentage: number, 
    size?: number, 
    strokeWidth?: number,
    color?: string 
  }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const strokeDasharray = circumference;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
      <div className="relative inline-block">
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="transparent"
            className="text-gray-200"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            className={`${color} transition-all duration-1000 ease-in-out`}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-bold">{Math.round(percentage)}%</span>
        </div>
      </div>
    );
  };

  // Calculate overall progress percentages
  const calculateOverallProgress = () => {
    const totalHours = data.hours.totalHours || 0;
    const totalContacts = data.patientContacts.totalPatientContacts || 0;
    
    const hoursProgress = Math.min((totalHours / 200) * 100, 100);
    const contactsProgress = Math.min((totalContacts / 100) * 100, 100);
    
    return {
      hours: hoursProgress,
      contacts: contactsProgress,
      overall: (hoursProgress + contactsProgress) / 2
    };
  };

  const overallProgress = calculateOverallProgress();

  return (
    <div className="space-y-6">
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="hours">Clinical Hours</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="pathology">Pathology</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Overall Progress */}
            <Card>
              <CardHeader>
                <CardTitle>Overall Progress</CardTitle>
                <CardDescription>
                  Your certification progress
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <ProgressRing 
                  percentage={overallProgress.overall} 
                  size={140}
                  color="text-green-600"
                />
              </CardContent>
            </Card>

            {/* Hours Progress */}
            <Card>
              <CardHeader>
                <CardTitle>Clinical Hours</CardTitle>
                <CardDescription>
                  Progress toward 200 hours
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <ProgressRing 
                  percentage={overallProgress.hours} 
                  size={140}
                  color="text-blue-600"
                />
              </CardContent>
            </Card>

            {/* Patient Contacts Progress */}
            <Card>
              <CardHeader>
                <CardTitle>Patient Contacts</CardTitle>
                <CardDescription>
                  Progress toward 100 contacts
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <ProgressRing 
                  percentage={overallProgress.contacts} 
                  size={140}
                  color="text-purple-600"
                />
              </CardContent>
            </Card>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-blue-600">
                  {data.hours.totalHours?.toFixed(1) || 0}
                </div>
                <p className="text-xs text-muted-foreground">Total Hours</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-green-600">
                  {data.patientContacts.totalPatientContacts || 0}
                </div>
                <p className="text-xs text-muted-foreground">Patient Contacts</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-purple-600">
                  {Object.values(data.cardiacSkills).reduce((sum, count) => sum + count, 0)}
                </div>
                <p className="text-xs text-muted-foreground">Cardiac Skills</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-orange-600">
                  {Object.values(data.airwaySkills).reduce((sum, count) => sum + count, 0)}
                </div>
                <p className="text-xs text-muted-foreground">Airway Skills</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Clinical Hours Tab */}
        <TabsContent value="hours" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Clinical Hours by Department</CardTitle>
              <CardDescription>
                Distribution of clinical hours across different departments
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SimpleBarChart 
                data={hoursData} 
                title="Clinical Hours"
                color="bg-blue-500"
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Skills Tab */}
        <TabsContent value="skills" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cardiac Skills */}
            <Card>
              <CardHeader>
                <CardTitle>Cardiac Skills</CardTitle>
                <CardDescription>
                  Completed cardiac procedures and skills
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SimpleBarChart 
                  data={cardiacData} 
                  title="Cardiac Skills"
                  color="bg-red-500"
                />
              </CardContent>
            </Card>

            {/* Airway Skills */}
            <Card>
              <CardHeader>
                <CardTitle>Airway Skills</CardTitle>
                <CardDescription>
                  Completed airway management skills
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SimpleBarChart 
                  data={airwayData} 
                  title="Airway Skills"
                  color="bg-green-500"
                />
              </CardContent>
            </Card>

            {/* Medication Skills */}
            <Card>
              <CardHeader>
                <CardTitle>Medication Skills</CardTitle>
                <CardDescription>
                  Completed medication administration skills
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SimpleBarChart 
                  data={medicationData} 
                  title="Medication Skills"
                  color="bg-purple-500"
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Pathology Tab */}
        <TabsContent value="pathology" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Patient Age Groups */}
            <Card>
              <CardHeader>
                <CardTitle>Patient Age Groups</CardTitle>
                <CardDescription>
                  Patient contacts by age group
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SimpleBarChart 
                  data={patientData} 
                  title="Patient Age Groups"
                  color="bg-indigo-500"
                />
              </CardContent>
            </Card>

            {/* Pathology Types */}
            <Card>
              <CardHeader>
                <CardTitle>Pathology Types</CardTitle>
                <CardDescription>
                  Patient contacts by pathology type
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SimpleBarChart 
                  data={pathologyData} 
                  title="Pathology Types"
                  color="bg-orange-500"
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}


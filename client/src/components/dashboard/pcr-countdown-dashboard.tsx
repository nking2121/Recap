import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { PcrStatus } from '../ui/pcr-status';

interface PcrCompletion {
  id: string;
  shiftId: string;
  studentId: string;
  deadline: string;
  completedAt?: string;
  status: 'pending' | 'completed' | 'overdue';
  createdAt: string;
  updatedAt: string;
}

interface Shift {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  shiftType: 'clinical' | 'field' | 'capstone' | 'lab';
  location: string;
}

interface PcrCountdownDashboardProps {
  studentId: string;
}

export function PcrCountdownDashboard({ studentId }: PcrCountdownDashboardProps) {
  const [pcrCompletions, setPcrCompletions] = useState<PcrCompletion[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPcrData();
  }, [studentId]);

  const fetchPcrData = async () => {
    try {
      setLoading(true);
      
      // Fetch PCR completions for the student
      const pcrResponse = await fetch(`/api/pcr-completions/student/${studentId}`);
      if (!pcrResponse.ok) throw new Error('Failed to fetch PCR completions');
      const pcrData = await pcrResponse.json();
      
      // Fetch shift details for each PCR completion
      const shiftIds = [...new Set(pcrData.map((pcr: PcrCompletion) => pcr.shiftId))];
      const shiftsData = await Promise.all(
        shiftIds.map(async (shiftId: string) => {
          const shiftResponse = await fetch(`/api/shifts/${shiftId}`);
          if (shiftResponse.ok) {
            return shiftResponse.json();
          }
          return null;
        })
      );
      
      setPcrCompletions(pcrData);
      setShifts(shiftsData.filter(Boolean));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch PCR data');
    } finally {
      setLoading(false);
    }
  };

  const handlePcrComplete = async (pcrId: string) => {
    try {
      const pcr = pcrCompletions.find(p => p.id === pcrId);
      if (!pcr) return;

      const response = await fetch(`/api/shifts/${pcr.shiftId}/pcr-complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ studentId }),
      });

      if (response.ok) {
        // Refresh the data
        await fetchPcrData();
      }
    } catch (error) {
      console.error('Error marking PCR as completed:', error);
    }
  };

  const getShiftDetails = (shiftId: string) => {
    return shifts.find(shift => shift.id === shiftId);
  };

  const pendingPcrs = pcrCompletions.filter(pcr => pcr.status === 'pending');
  const completedPcrs = pcrCompletions.filter(pcr => pcr.status === 'completed');
  const overduePcrs = pcrCompletions.filter(pcr => {
    if (pcr.status !== 'pending') return false;
    const deadline = new Date(pcr.deadline);
    const now = new Date();
    return deadline < now;
  });

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2">Loading PCR data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-red-600">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
            <p>Error loading PCR data: {error}</p>
            <Button onClick={fetchPcrData} className="mt-2">
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <Clock className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-gray-600">Pending PCRs</p>
                <p className="text-2xl font-bold text-blue-600">{pendingPcrs.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="h-8 w-8 text-red-600" />
              <div>
                <p className="text-sm text-gray-600">Overdue PCRs</p>
                <p className="text-2xl font-bold text-red-600">{overduePcrs.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <CheckCircle className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-gray-600">Completed PCRs</p>
                <p className="text-2xl font-bold text-green-600">{completedPcrs.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending PCRs */}
      {pendingPcrs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-blue-600" />
              <span>Pending PCR Completions</span>
              <Badge variant="secondary">{pendingPcrs.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingPcrs.map((pcr) => {
              const shift = getShiftDetails(pcr.shiftId);
              if (!shift) return null;

              return (
                <div key={pcr.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h4 className="font-medium">{shift.title}</h4>
                      <p className="text-sm text-gray-600">
                        {shift.shiftType} • {new Date(shift.date).toLocaleDateString()} • {shift.startTime}-{shift.endTime}
                      </p>
                      <p className="text-sm text-gray-600">{shift.location}</p>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {shift.shiftType}
                    </Badge>
                  </div>
                  
                  <PcrStatus
                    deadline={pcr.deadline}
                    status={pcr.status}
                    shiftId={pcr.shiftId}
                    studentId={studentId}
                    onComplete={() => handlePcrComplete(pcr.id)}
                    showActions={true}
                  />
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Completed PCRs */}
      {completedPcrs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span>Completed PCRs</span>
              <Badge variant="secondary">{completedPcrs.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {completedPcrs.map((pcr) => {
              const shift = getShiftDetails(pcr.shiftId);
              if (!shift) return null;

              return (
                <div key={pcr.id} className="border rounded-lg p-4 bg-green-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{shift.title}</h4>
                      <p className="text-sm text-gray-600">
                        Completed on {pcr.completedAt ? new Date(pcr.completedAt).toLocaleDateString() : 'Unknown'}
                      </p>
                    </div>
                    <Badge className="bg-green-100 text-green-800 border-green-200">
                      Completed
                    </Badge>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* No PCRs Message */}
      {pcrCompletions.length === 0 && (
        <Card>
          <CardContent className="p-6 text-center text-gray-500">
            <Clock className="h-12 w-12 mx-auto mb-2 text-gray-400" />
            <p>No PCR completions found for your shifts.</p>
            <p className="text-sm">PCRs will appear here when you sign up for clinical or field shifts.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}


import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { Badge } from './badge';
import { Button } from './button';
import { Card, CardContent } from './card';

interface PcrStatusProps {
  deadline: string | Date;
  status: 'pending' | 'completed' | 'overdue';
  shiftId: string;
  studentId: string;
  onComplete?: () => void;
  showActions?: boolean;
}

export function PcrStatus({ 
  deadline, 
  status, 
  shiftId, 
  studentId, 
  onComplete, 
  showActions = true 
}: PcrStatusProps) {
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const [isOverdue, setIsOverdue] = useState(false);

  useEffect(() => {
    const calculateTimeRemaining = () => {
      const now = new Date();
      const deadlineDate = new Date(deadline);
      const diff = deadlineDate.getTime() - now.getTime();

      if (diff <= 0) {
        setIsOverdue(true);
        setTimeRemaining('Overdue');
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) {
        setTimeRemaining(`${days}d ${hours}h ${minutes}m`);
      } else if (hours > 0) {
        setTimeRemaining(`${hours}h ${minutes}m`);
      } else {
        setTimeRemaining(`${minutes}m`);
      }
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [deadline]);

  const getStatusIcon = () => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'overdue':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return isOverdue ? 
          <AlertTriangle className="h-4 w-4 text-red-600" /> : 
          <Clock className="h-4 w-4 text-blue-600" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'overdue':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return isOverdue ? 
          'bg-red-100 text-red-800 border-red-200' : 
          'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'overdue':
        return 'Overdue';
      default:
        return isOverdue ? 'Overdue' : 'Pending';
    }
  };

  const handleComplete = async () => {
    try {
      const response = await fetch(`/api/shifts/${shiftId}/pcr-complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ studentId }),
      });

      if (response.ok) {
        onComplete?.();
      } else {
        console.error('Failed to mark PCR as completed');
      }
    } catch (error) {
      console.error('Error marking PCR as completed:', error);
    }
  };

  return (
    <Card className="border-l-4 border-l-blue-500">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {getStatusIcon()}
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-medium">PCR Status</span>
                <Badge className={getStatusColor()}>
                  {getStatusText()}
                </Badge>
              </div>
              <div className="text-sm text-gray-600 mt-1">
                Deadline: {new Date(deadline).toLocaleString()}
              </div>
            </div>
          </div>
          
          <div className="text-right">
            {status !== 'completed' && (
              <div className="text-sm text-gray-600 mb-2">
                Time remaining: <span className="font-mono">{timeRemaining}</span>
              </div>
            )}
            
            {showActions && status === 'pending' && !isOverdue && (
              <Button 
                size="sm" 
                onClick={handleComplete}
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Mark Complete
              </Button>
            )}
            
            {showActions && status === 'pending' && isOverdue && (
              <div className="text-sm text-red-600 font-medium">
                Contact admin to reopen
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}


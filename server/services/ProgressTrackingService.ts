import { db } from '../db';
import { storage } from '../storage';
import { studentCompletions } from '@shared/schema';
import { Shift, LabSession } from '@shared/schema';

export class ProgressTrackingService {
  
  /**
   * Track shift completion and calculate clinical hours
   */
  async trackShiftCompletion(shift: Shift, studentId: string, cohortId: string): Promise<void> {
    try {
      console.log('Tracking shift completion for student:', studentId, 'shift:', shift.id);
      
      // Calculate shift duration in hours
      const shiftHours = this.calculateShiftHours(shift.startTime, shift.endTime);
      
      // Create completion record for shift hours
      const completion = {
        id: crypto.randomUUID(),
        studentId,
        cohortId,
        requirementType: 'clinical' as const,
        category: 'hours',
        subcategory: this.getShiftHoursCategory(shift),
        quantity: shiftHours,
        completedAt: new Date(),
        shiftId: shift.id,
        notes: `Shift completion: ${shift.title}`,
        status: 'completed' as const,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      await db.insert(studentCompletions).values(completion);
      console.log('Created completion record for shift hours');
      
      // Update progress summary
      await this.updateProgressSummary(studentId, cohortId);
      
    } catch (error) {
      console.error('Error tracking shift completion:', error);
      throw new Error(`Failed to track shift completion: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  
  /**
   * Track lab session completion
   */
  async trackLabCompletion(labSession: LabSession, studentId: string, cohortId: string): Promise<void> {
    try {
      console.log('Tracking lab session completion for student:', studentId, 'session:', labSession.id);
      
      // Create completion record for lab session
      const completion = {
        id: crypto.randomUUID(),
        studentId,
        cohortId,
        requirementType: 'lab' as const,
        category: 'labSessions',
        subcategory: labSession.sessionType || 'lab_session',
        quantity: 1, // Each lab session counts as 1
        completedAt: new Date(),
        labSessionId: labSession.id,
        instructorId: labSession.instructorId,
        notes: `Lab session completion: ${labSession.title}`,
        status: 'completed' as const,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      await db.insert(studentCompletions).values(completion);
      console.log('Created completion record for lab session');
      
      // Update progress summary
      await this.updateProgressSummary(studentId, cohortId);
      
    } catch (error) {
      console.error('Error tracking lab session completion:', error);
      throw new Error(`Failed to track lab session completion: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  
  /**
   * Update the student progress summary table
   */
  async updateProgressSummary(studentId: string, cohortId: string): Promise<void> {
    const updated = await storage.updateStudentProgressSummary(studentId, cohortId);
    if (!updated) throw new Error('Failed to update progress summary');
  }
  
  // Helper methods
  private calculateShiftHours(startTime: string, endTime: string): number {
    try {
      const [startHour, startMinute] = startTime.split(':').map(Number);
      const [endHour, endMinute] = endTime.split(':').map(Number);
      
      let startMinutes = startHour * 60 + startMinute;
      let endMinutes = endHour * 60 + endMinute;
      
      // Handle overnight shifts
      if (endMinutes < startMinutes) {
        endMinutes += 24 * 60; // Add 24 hours
      }
      
      const durationMinutes = endMinutes - startMinutes;
      const durationHours = durationMinutes / 60;
      
      // Round to 2 decimal places
      return Math.round(durationHours * 100) / 100;
    } catch (error) {
      console.error('Error calculating shift hours:', error);
      return 0;
    }
  }
  
  private getShiftHoursCategory(shift: Shift): string {
    // Map shift location/type to specific hour categories
    const location = shift.location?.toLowerCase() || '';
    const shiftType = shift.shiftType?.toLowerCase() || '';
    
    if (shiftType === 'capstone') return 'fieldInternshipHours';
    if (location.includes('emergency') || location.includes('ed')) {
      return 'emergencyDepartment';
    } else if (location.includes('icu') || location.includes('intensive')) {
      return 'icu';
    } else if (location.includes('labor') || location.includes('delivery') || location.includes('ob')) {
      return 'laborAndDelivery';
    } else if (location.includes('or') || location.includes('operating')) {
      return 'or';
    } else if (location.includes('cath') || location.includes('cardiac')) {
      return 'cathLab';
    } else if (location.includes('psych') || location.includes('psychiatric')) {
      return 'psych';
    } else if (shiftType === 'field' || location.includes('ambulance') || location.includes('ems') || location.includes('metro')) {
      return 'fieldEMS';
    } else if (location.includes('medical director') || location.includes('med director')) {
      return 'medicalDirector';
    } else {
      return 'otherClinicalHours';
    }
  }
  
}

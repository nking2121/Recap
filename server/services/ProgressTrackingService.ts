import { db } from '../db';
import { studentCompletions, studentProgressSummary } from '@shared/schema';
import { eq, and, sql } from 'drizzle-orm';
import { PatientCareReport, IsolatedSkillsReport, Shift, LabSession } from '@shared/schema';
import { getPcrRequirementMappings } from '../config/pcrRequirementMappings';
import { ProgressCalculationEngine } from './ProgressCalculationEngine';

export class ProgressTrackingService {
  
  /**
   * Track PCR completion and create corresponding student completion records
   */
  async trackPcrCompletion(pcr: PatientCareReport): Promise<void> {
    try {
      console.log('Tracking PCR completion for student:', pcr.studentId);
      
      // Create completion records based on PCR content
      const completions = await this.createPcrCompletions(pcr);
      
      // Insert all completion records
      if (completions.length > 0) {
        await db.insert(studentCompletions).values(completions);
        console.log(`Created ${completions.length} completion records for PCR`);
      }
      
      // Update progress summary
      await this.updateProgressSummary(pcr.studentId, pcr.cohortId!);
      
    } catch (error) {
      console.error('Error tracking PCR completion:', error);
      throw new Error(`Failed to track PCR completion: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  
  /**
   * Track isolated skills completion
   */
  async trackIsolatedSkillsCompletion(skill: IsolatedSkillsReport): Promise<void> {
    try {
      console.log('Tracking isolated skills completion for student:', skill.studentId);
      
      // Create completion record for the skill
      const completion = {
        id: crypto.randomUUID(),
        studentId: skill.studentId,
        cohortId: skill.cohortId!,
        requirementType: 'lab' as const,
        category: skill.category,
        subcategory: skill.skillName,
        quantity: 1, // Each skill completion counts as 1
        completedAt: new Date(),
        shiftId: skill.shiftId,
        instructorId: skill.reviewedBy || undefined,
        notes: skill.studentNotes || undefined,
        status: skill.competencyLevel === 'successful' ? 'completed' : 'pending' as const,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      await db.insert(studentCompletions).values(completion);
      console.log('Created completion record for isolated skill');
      
      // Update progress summary
      await this.updateProgressSummary(skill.studentId, skill.cohortId!);
      
    } catch (error) {
      console.error('Error tracking isolated skills completion:', error);
      throw new Error(`Failed to track isolated skills completion: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  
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
    try {
      console.log('Updating progress summary for student:', studentId);
      
      // Get all completions for this student in this cohort
      const completions = await db.select()
        .from(studentCompletions)
        .where(and(
          eq(studentCompletions.studentId, studentId),
          eq(studentCompletions.cohortId, cohortId)
        ));
      
      // Calculate progress summary
      const summary = this.calculateProgressSummary(completions);
      
      // Upsert the progress summary
      await db.insert(studentProgressSummary).values({
        studentId,
        cohortId,
        certificationLevel: summary.certificationLevel,
        ...summary.hours,
        ...summary.patientContacts,
        ...summary.pathology,
        ...summary.cardiacSkills,
        ...summary.airwaySkills,
        ...summary.medicationSkills,
        ...summary.labSkills,
        ...summary.labSimulations,
        lastUpdated: new Date()
      }).onConflictDoUpdate({
        target: studentProgressSummary.studentId,
        set: {
          ...summary.hours,
          ...summary.patientContacts,
          ...summary.pathology,
          ...summary.cardiacSkills,
          ...summary.airwaySkills,
          ...summary.medicationSkills,
          ...summary.labSkills,
          ...summary.labSimulations,
          lastUpdated: new Date()
        }
      });
      
      console.log('Progress summary updated successfully');
      
    } catch (error) {
      console.error('Error updating progress summary:', error);
      throw new Error(`Failed to update progress summary: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  
  // Helper methods
  private async createPcrCompletions(pcr: PatientCareReport): Promise<any[]> {
    const completions: any[] = [];
    
    // Get requirement mappings for this PCR
    const mappings = getPcrRequirementMappings(pcr);
    
    // Create completion records for each requirement met
    mappings.forEach(mapping => {
      const completion = {
        id: crypto.randomUUID(),
        studentId: pcr.studentId,
        cohortId: pcr.cohortId!,
        requirementType: mapping.requirementType,
        category: mapping.category,
        subcategory: mapping.subcategory,
        quantity: mapping.quantity,
        completedAt: new Date(),
        shiftId: pcr.shiftId,
        notes: `PCR completion: ${pcr.chiefComplaint}`,
        status: 'completed' as const,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      completions.push(completion);
    });
    
    // Add patient age contact if available
    if (pcr.patientAge !== null && pcr.patientAge !== undefined) {
      const ageCategory = this.getPatientAgeCategory(pcr.patientAge);
      if (ageCategory) {
        const ageCompletion = {
          id: crypto.randomUUID(),
          studentId: pcr.studentId,
          cohortId: pcr.cohortId!,
          requirementType: 'clinical' as const,
          category: 'patient_assessment_age',
          subcategory: ageCategory,
          quantity: 1,
          completedAt: new Date(),
          shiftId: pcr.shiftId,
          notes: `Patient contact: ${pcr.patientAge} years old`,
          status: 'completed' as const,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        
        completions.push(ageCompletion);
      }
    }
    
    return completions;
  }
  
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
  
  private getPatientAgeCategory(age: number): string | null {
    // OEMS Standard Age Categories
    if (age <= 0.25) return 'neonate_0_30_days';           // 0-30 days (0.25 years)
    if (age <= 1) return 'infant_1month_1year';            // 1 month - 1 year
    if (age <= 2) return 'toddler_1_2_years';              // 1-2 years
    if (age <= 5) return 'preschool_3_5_years';            // 3-5 years
    if (age <= 12) return 'school_aged_6_12_years';        // 6-12 years
    if (age <= 18) return 'adolescent_13_18_years';        // 13-18 years
    if (age <= 64) return 'adult_19_64_years';             // 19-64 years
    if (age >= 65) return 'geriatric_65_plus';             // 65+ years
    return null;
  }
  
  private calculateProgressSummary(completions: any[]): any {
    const calculationEngine = new ProgressCalculationEngine();
    return calculationEngine.calculateOverallProgress(completions);
  }
}

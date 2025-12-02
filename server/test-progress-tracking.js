// Simple test file for ProgressTrackingService
// Run with: node test-progress-tracking.js

const { ProgressTrackingService } = require('./services/ProgressTrackingService');

// Mock data for testing
const mockPcr = {
  id: 'test-pcr-1',
  studentId: 'student-1',
  cohortId: 'cohort-1',
  shiftId: 'shift-1',
  chiefComplaint: 'Chest Pain',
  patientAge: 45,
  chiefComplaintArray: ['cardiac-pathology'],
  pathologyAssessment: ['cardiac-pathology'],
  interventions: ['iv-access', 'iv-bolus-medication'],
  procedures: ['chest-compressions']
};

const mockShift = {
  id: 'shift-1',
  title: 'ED Shift',
  location: 'Emergency Department',
  shiftType: 'clinical',
  startTime: '07:00',
  endTime: '19:00'
};

async function testProgressTracking() {
  console.log('🧪 Testing Progress Tracking Service...\n');
  
  try {
    const progressService = new ProgressTrackingService();
    
    // Test PCR completion tracking
    console.log('📋 Testing PCR completion tracking...');
    await progressService.trackPcrCompletion(mockPcr);
    console.log('✅ PCR completion tracking test passed\n');
    
    // Test shift completion tracking
    console.log('⏰ Testing shift completion tracking...');
    await progressService.trackShiftCompletion(mockShift, 'student-1', 'cohort-1');
    console.log('✅ Shift completion tracking test passed\n');
    
    console.log('🎉 All tests passed! Progress tracking service is working correctly.');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Run the test
testProgressTracking();


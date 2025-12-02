import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import type { Express } from 'express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'RECAP - EMS Training Management API',
      version: '1.0.0',
      description: 'API documentation for the RECAP EMS training and clinical shift management system',
      contact: {
        name: 'API Support',
        email: 'support@recap-ems.com'
      }
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5000}`,
        description: 'Development server'
      }
    ],
    tags: [
      {
        name: 'Patients',
        description: 'Patient management endpoints'
      },
      {
        name: 'Lab Results', 
        description: 'Laboratory test results management'
      },
      {
        name: 'Equipment',
        description: 'Medical equipment tracking'
      },
      {
        name: 'Alerts',
        description: 'System alerts and notifications'
      },
      {
        name: 'Cohorts',
        description: 'Student cohort management'
      },
      {
        name: 'Students',
        description: 'Student registration and management'
      },
      {
        name: 'Shifts',
        description: 'Clinical shift scheduling and management'
      },
      {
        name: 'Instructors',
        description: 'Instructor management and assignments'
      },
      {
        name: 'Reports',
        description: 'PCR and evaluation reports'
      },
      {
        name: 'Skills',
        description: 'Skills assessment and tracking'
      }
    ],
    components: {
      schemas: {
        Error: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              description: 'Error message'
            },
            error: {
              type: 'object',
              description: 'Additional error details'
            }
          }
        },
        Patient: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'Unique patient identifier'
            },
            name: {
              type: 'string',
              description: 'Patient full name'
            },
            age: {
              type: 'integer',
              description: 'Patient age'
            },
            gender: {
              type: 'string',
              enum: ['male', 'female', 'other'],
              description: 'Patient gender'
            },
            medicalHistory: {
              type: 'string',
              description: 'Patient medical history'
            },
            allergies: {
              type: 'string',
              description: 'Known allergies'
            },
            medications: {
              type: 'string',
              description: 'Current medications'
            }
          }
        },
        Cohort: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'Unique cohort identifier'
            },
            name: {
              type: 'string',
              description: 'Cohort name'
            },
            description: {
              type: 'string',
              description: 'Cohort description'
            },
            startDate: {
              type: 'string',
              format: 'date',
              description: 'Cohort start date'
            },
            endDate: {
              type: 'string',
              format: 'date',
              description: 'Cohort end date'
            },
            certificationLevel: {
              type: 'string',
              enum: ['emr', 'emt', 'aemt', 'paramedic'],
              description: 'Certification level for this cohort'
            }
          }
        },
        Shift: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'Unique shift identifier'
            },
            title: {
              type: 'string',
              description: 'Shift title'
            },
            description: {
              type: 'string',
              description: 'Shift description'
            },
            location: {
              type: 'string',
              description: 'Shift location'
            },
            date: {
              type: 'string',
              format: 'date',
              description: 'Shift date'
            },
            startTime: {
              type: 'string',
              description: 'Shift start time'
            },
            endTime: {
              type: 'string',
              description: 'Shift end time'
            },
            maxStudents: {
              type: 'integer',
              description: 'Maximum number of students for this shift'
            },
            status: {
              type: 'string',
              enum: ['open', 'closed', 'cancelled'],
              description: 'Shift status'
            }
          }
        }
      }
    }
  },
  apis: ['./server/routes.ts', './server/index.ts'], // paths to files containing OpenAPI definitions
};

const specs = swaggerJsdoc(options);

export function setupSwagger(app: Express): void {
  // Swagger page
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: "RECAP API Documentation"
  }));

  // Docs in JSON format
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });

  console.log('📚 Swagger UI available at: http://localhost:' + (process.env.PORT || 5000) + '/api-docs');
}

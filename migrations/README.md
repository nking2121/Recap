# Database Migrations

## Enrollment System Migration

This migration creates a new, more efficient enrollment system to replace the old `cohort_students` table.

### What This Migration Does

1. **Creates `current_enrollments` table** - One active enrollment per student
2. **Creates `enrollment_history` table** - Complete audit trail of all enrollment changes
3. **Adds proper constraints** - Foreign keys and data validation
4. **Creates performance indexes** - For fast queries

### How to Run the Migration

#### Option 1: Manual SQL Execution
1. Connect to your PostgreSQL database
2. Run the SQL commands in `001_create_enrollment_tables.sql`
3. Verify the tables were created successfully

#### Option 2: Using Drizzle Kit (Recommended)
1. Run the migration command:
   ```bash
   npm run db:push
   ```
2. This will automatically apply the schema changes

### Verification

After running the migration, verify the tables exist:

```sql
-- Check if tables were created
SELECT table_name FROM information_schema.tables 
WHERE table_name IN ('current_enrollments', 'enrollment_history');

-- Check table structure
\d current_enrollments
\d enrollment_history
```

### Rollback (If Needed)

If you need to rollback, you can drop the new tables:

```sql
DROP TABLE IF EXISTS enrollment_history;
DROP TABLE IF EXISTS current_enrollments;
```

### Benefits of the New System

- **Performance**: Fast queries with proper indexing
- **Data Integrity**: One active enrollment per student enforced by database
- **Audit Trail**: Complete history of all enrollment changes
- **Scalability**: Efficient for large numbers of students and cohorts

### Next Steps

After running this migration:
1. Test the new API endpoints
2. Verify the student dropdown now shows empty when no students are enrolled
3. Consider migrating existing data from `cohort_students` if needed

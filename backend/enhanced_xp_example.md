# Enhanced XP System - API Usage Examples

The XP system has been enhanced to return level information along with XP data. Here's how it works:

## Level System

- **Level 1**: Requires 100 XP (0-99 XP)
- **Level 2**: Requires 200 XP (100-299 XP) 
- **Level 3**: Requires 300 XP (300-599 XP)
- **Level N**: Requires N × 100 XP

## API Response Format

All XP endpoints now return the enhanced response:

```json
{
  "uid": "user123",
  "total_xp": 295,
  "current_level": 2,
  "current_level_xp": 195,
  "xp_needed_for_next_level": 5,
  "last_updated": "2025-06-25T11:38:00Z"
}
```

## Example Calculations

### User with 295 XP (Your Example)
- **Total XP**: 295
- **Level 1**: Consumes 100 XP (0-99)
- **Level 2**: Has 195 out of 200 XP needed
- **Current Level**: 2
- **Current Level XP**: 195/200
- **XP Needed for Next Level**: 5

### User with 0 XP (New User)
- **Total XP**: 0
- **Current Level**: 1
- **Current Level XP**: 0/100
- **XP Needed for Next Level**: 100

### User with 450 XP (Mid Level 3)
- **Total XP**: 450
- **Level 1**: 100 XP consumed
- **Level 2**: 200 XP consumed
- **Level 3**: 150 out of 300 XP
- **Current Level**: 3
- **Current Level XP**: 150/300
- **XP Needed for Next Level**: 150

## API Endpoints

### GET /user/{uid}/xp
Returns current XP and level information for a user.

### POST /user/{uid}/xp/add
Add XP to user's current total. Request body:
```json
{
  "xp": 50
}
```

### PUT /user/{uid}/xp
Set user's XP to a specific value. Request body:
```json
{
  "xp": 295
}
```

All endpoints now return the same enhanced response format with level calculations.

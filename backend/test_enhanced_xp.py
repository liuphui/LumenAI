#!/usr/bin/env python3
"""
Test script for the enhanced XP system with level calculations
"""

import asyncio
import sys
import os

# Add the src directory to the Python path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

from app.services.firestore_service import UserXPService

def test_level_calculations():
    """Test the level calculation logic with various XP values"""
    
    test_cases = [
        # (total_xp, expected_level, expected_current_level_xp, expected_xp_needed)
        (0, 1, 0, 100),          # Start of level 1
        (50, 1, 50, 50),         # Middle of level 1
        (99, 1, 99, 1),          # End of level 1
        (100, 2, 0, 200),        # Start of level 2
        (295, 2, 195, 5),        # Your example: 295 XP
        (299, 2, 199, 1),        # End of level 2
        (300, 3, 0, 300),        # Start of level 3
        (450, 3, 150, 150),      # Middle of level 3
        (600, 4, 0, 400),        # Start of level 4
        (1000, 5, 0, 500),       # Start of level 5
        (1500, 6, 0, 600),       # Start of level 6
    ]
    
    print("Testing level calculation logic:")
    print("=" * 60)
    print(f"{'Total XP':<10} | {'Level':<6} | {'Level XP':<9} | {'XP Needed':<10} | {'Status'}")
    print("-" * 60)
    
    all_passed = True
    
    for total_xp, expected_level, expected_current_xp, expected_needed in test_cases:
        level, current_xp, xp_needed = UserXPService.calculate_level_info(total_xp)
        
        passed = (level == expected_level and 
                 current_xp == expected_current_xp and 
                 xp_needed == expected_needed)
        
        status = "✓ PASS" if passed else "✗ FAIL"
        if not passed:
            all_passed = False
        
        print(f"{total_xp:<10} | {level:<6} | {current_xp:<9} | {xp_needed:<10} | {status}")
        
        if not passed:
            print(f"    Expected: Level {expected_level}, Current XP {expected_current_xp}, Needed {expected_needed}")
            print(f"    Got:      Level {level}, Current XP {current_xp}, Needed {xp_needed}")
    
    print("-" * 60)
    print(f"Overall result: {'✓ ALL TESTS PASSED' if all_passed else '✗ SOME TESTS FAILED'}")
    
    return all_passed

def test_level_progression():
    """Test that the level progression makes sense"""
    print("\nTesting level progression:")
    print("=" * 40)
    
    # Test first few levels to show progression
    cumulative_xp = 0
    for level in range(1, 6):
        xp_for_level = level * 100
        cumulative_xp += xp_for_level
        
        # Test at the start of each level
        calc_level, calc_current_xp, calc_needed = UserXPService.calculate_level_info(cumulative_xp)
        
        print(f"Level {level}: Requires {xp_for_level} XP (Total: {cumulative_xp})")
        print(f"  At {cumulative_xp} XP: Level {calc_level + 1}, Current: {calc_current_xp}, Needed: {calc_needed}")

if __name__ == "__main__":
    print("Enhanced XP System Test")
    print("=" * 50)
    
    success = test_level_calculations()
    test_level_progression()
    
    if success:
        print("\n🎉 All tests passed! The enhanced XP system is working correctly.")
        print("\nExample usage:")
        print("- User with 295 XP is at Level 2 with 195/200 XP (needs 5 more XP)")
        print("- User with 0 XP is at Level 1 with 0/100 XP (needs 100 more XP)")
    else:
        print("\n❌ Some tests failed. Please check the implementation.")
        sys.exit(1)

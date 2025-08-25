import random
from typing import List, Dict

class RelaxingActivityService:
    _activities: List[Dict] = [
        {
            "id": "box-breathing",
            "name": "Box Breathing",
            "duration": "5 min",
            "category": "breathing",
            "difficulty": "beginner",
            "icon": "air",
            "instructions": "1. Sit comfortably with your back straight\n2. Inhale slowly through your nose for 4 counts\n3. Hold your breath for 4 counts\n4. Exhale slowly through your mouth for 4 counts\n5. Hold empty for 4 counts\n6. Repeat this cycle",
            "description": "A simple breathing technique to reduce stress and anxiety",
            "timer_duration": 300
        },
        {
            "id": "deep-breathing",
            "name": "Deep Breathing",
            "duration": "7 min",
            "category": "breathing",
            "difficulty": "beginner",
            "icon": "waves",
            "instructions": "1. Find a quiet, comfortable place to sit or lie down\n2. Place one hand on your chest, one on your belly\n3. Breathe in slowly through your nose, expanding your belly\n4. Exhale slowly through your mouth\n5. Focus on making your exhale longer than your inhale",
            "description": "Calm your nervous system with deep, intentional breathing",
            "timer_duration": 420
        },
        {
            "id": "4-7-8-breathing",
            "name": "4-7-8 Breathing",
            "duration": "6 min",
            "category": "breathing",
            "difficulty": "intermediate",
            "icon": "air",
            "instructions": "1. Exhale completely through your mouth\n2. Inhale through your nose for 4 counts\n3. Hold your breath for 7 counts\n4. Exhale through your mouth for 8 counts\n5. Repeat 3-4 times",
            "description": "A powerful technique for reducing anxiety and promoting sleep",
            "timer_duration": 360
        },
        {
            "id": "morning-meditation",
            "name": "Morning Meditation",
            "duration": "10 min",
            "category": "meditation",
            "difficulty": "beginner",
            "icon": "self-improvement",
            "instructions": "1. Sit comfortably with your spine straight\n2. Close your eyes and take three deep breaths\n3. Focus on your natural breathing rhythm\n4. When thoughts arise, gently return focus to your breath\n5. Set an intention for your day",
            "description": "Start your day with clarity and calm focus",
            "timer_duration": 600
        },
        {
            "id": "body-scan",
            "name": "Body Scan Meditation",
            "duration": "20 min",
            "category": "meditation",
            "difficulty": "intermediate",
            "icon": "spa",
            "instructions": "1. Lie down comfortably on your back\n2. Close your eyes and take several deep breaths\n3. Starting with your toes, mentally scan each part of your body\n4. Notice any sensations without trying to change them\n5. Move slowly up through your entire body\n6. End by taking awareness of your whole body",
            "description": "Release tension and increase body awareness",
            "timer_duration": 1200
        },
        {
            "id": "loving-kindness",
            "name": "Loving Kindness Meditation",
            "duration": "15 min",
            "category": "meditation",
            "difficulty": "beginner",
            "icon": "favorite",
            "instructions": "1. Sit comfortably and close your eyes\n2. Begin by sending loving thoughts to yourself\n3. Extend these feelings to loved ones\n4. Include neutral people in your life\n5. Send kindness to difficult people\n6. Finally, extend love to all beings",
            "description": "Cultivate compassion and reduce negative emotions",
            "timer_duration": 900
        },
        {
            "id": "five-senses",
            "name": "5-4-3-2-1 Grounding",
            "duration": "5 min",
            "category": "grounding",
            "difficulty": "beginner",
            "icon": "nature",
            "instructions": "1. Take a deep breath and look around you\n2. Name 5 things you can see\n3. Name 4 things you can touch\n4. Name 3 things you can hear\n5. Name 2 things you can smell\n6. Name 1 thing you can taste",
            "description": "Anchor yourself in the present moment when feeling overwhelmed",
            "timer_duration": 300
        },
        {
            "id": "mindful-observation",
            "name": "Mindful Observation",
            "duration": "8 min",
            "category": "grounding",
            "difficulty": "beginner",
            "icon": "visibility",
            "instructions": "1. Choose an object in your environment\n2. Observe it as if seeing it for the first time\n3. Notice its colors, textures, shapes\n4. Avoid labeling or judging\n5. Simply observe with curiosity",
            "description": "Develop present-moment awareness through focused attention",
            "timer_duration": 480
        },
        {
            "id": "earthing-practice",
            "name": "Earthing Practice",
            "duration": "12 min",
            "category": "grounding",
            "difficulty": "easy",
            "icon": "grass",
            "instructions": "1. Go outside and find a natural surface\n2. Remove your shoes if possible\n3. Stand or sit on grass, sand, or earth\n4. Feel the connection between your body and the ground\n5. Take slow, deep breaths\n6. Imagine roots growing from your feet into the earth",
            "description": "Connect with nature to reduce stress and improve mood",
            "timer_duration": 720
        },
        {
            "id": "gentle-stretching",
            "name": "Gentle Stretching",
            "duration": "12 min",
            "category": "movement",
            "difficulty": "easy",
            "icon": "accessibility",
            "instructions": "1. Start in a comfortable standing position\n2. Gently roll your shoulders backward and forward\n3. Slowly turn your head side to side\n4. Reach your arms overhead and gently stretch\n5. Touch your toes or reach toward the ground\n6. Hold each stretch for 30 seconds",
            "description": "Release physical tension and improve circulation",
            "timer_duration": 720
        },
        {
            "id": "desk-yoga",
            "name": "Desk Yoga",
            "duration": "10 min",
            "category": "movement",
            "difficulty": "easy",
            "icon": "airline-seat-recline-normal",
            "instructions": "1. Sit tall in your chair with feet flat on floor\n2. Shoulder rolls - 5 forward, 5 backward\n3. Neck stretches - hold each side for 15 seconds\n4. Seated spinal twist - hold each side\n5. Ankle circles and calf raises\n6. Deep breathing to finish",
            "description": "Combat desk-related tension and improve posture",
            "timer_duration": 600
        },
        {
            "id": "walking-meditation",
            "name": "Walking Meditation",
            "duration": "15 min",
            "category": "movement",
            "difficulty": "beginner",
            "icon": "directions-walk",
            "instructions": "1. Find a quiet path 10-20 steps long\n2. Walk very slowly, focusing on each step\n3. Feel your feet touching the ground\n4. When you reach the end, pause and turn around\n5. Continue walking back and forth mindfully\n6. If your mind wanders, gently return focus to walking",
            "description": "Combine movement with mindfulness for mental clarity",
            "timer_duration": 900
        },
        {
            "id": "gratitude-practice",
            "name": "Gratitude Practice",
            "duration": "8 min",
            "category": "reflection",
            "difficulty": "beginner",
            "icon": "edit",
            "instructions": "1. Find a quiet space with paper and pen\n2. Take three deep breaths to center yourself\n3. Write down 3 things you're grateful for today\n4. For each item, write why you're grateful\n5. Include small and large things\n6. Read your list and feel the gratitude",
            "description": "Shift focus to positive aspects of life and improve mood",
            "timer_duration": 480
        },
        {
            "id": "worry-time",
            "name": "Worry Time",
            "duration": "10 min",
            "category": "reflection",
            "difficulty": "intermediate",
            "icon": "lightbulb-outline",
            "instructions": "1. Set aside this dedicated time for worrying\n2. Write down everything that's troubling you\n3. For each worry, ask: \"Is this in my control?\"\n4. For controllable worries, write one small action step\n5. For uncontrollable worries, practice acceptance\n6. When worry time ends, redirect attention to the present",
            "description": "Contain and process worries in a structured way",
            "timer_duration": 600
        },
        {
            "id": "intention-setting",
            "name": "Daily Intention Setting",
            "duration": "6 min",
            "category": "reflection",
            "difficulty": "beginner",
            "icon": "track-changes",
            "instructions": "1. Sit quietly and take several deep breaths\n2. Reflect on how you want to feel today\n3. Choose one word that captures this feeling\n4. Write down 2-3 actions that align with this intention\n5. Visualize yourself embodying this intention\n6. Carry this intention with you throughout the day",
            "description": "Create purposeful direction for your day and activities",
            "timer_duration": 360
        },
        {
            "id": "progressive-muscle-relaxation",
            "name": "Progressive Muscle Relaxation",
            "duration": "18 min",
            "category": "relaxation",
            "difficulty": "beginner",
            "icon": "hotel",
            "instructions": "1. Lie down comfortably on your back\n2. Starting with your toes, tense each muscle group for 5 seconds\n3. Then completely relax that muscle group\n4. Move systematically through your entire body\n5. Notice the contrast between tension and relaxation\n6. End with your whole body completely relaxed",
            "description": "Systematically release physical tension throughout your body",
            "timer_duration": 1080
        },
        {
            "id": "guided-visualization",
            "name": "Peaceful Place Visualization",
            "duration": "12 min",
            "category": "relaxation",
            "difficulty": "beginner",
            "icon": "landscape",
            "instructions": "1. Close your eyes and take deep breaths\n2. Imagine a place where you feel completely safe and peaceful\n3. Engage all your senses - what do you see, hear, smell?\n4. Notice how your body feels in this peaceful place\n5. Stay here as long as you need\n6. Know you can return to this place anytime",
            "description": "Use imagination to create a mental refuge for stress relief",
            "timer_duration": 720
        }
    ]

    @staticmethod
    async def get_random_activity() -> Dict:
        """Get a random relaxing activity with all its details"""
        return random.choice(RelaxingActivityService._activities)

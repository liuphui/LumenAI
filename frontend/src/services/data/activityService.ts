import * as yaml from 'js-yaml';
import { Asset } from 'expo-asset';

export interface Activity {
  id: string;
  name: string;
  duration: string;
  category: string;
  difficulty: string;
  icon: string;
  instructions: string;
  description: string;
  timer_duration: number;
}

export interface ActivityData {
  activities: Activity[];
}

class ActivityService {
  private activities: Activity[] = [];
  private dailySelection: {
    featured: Activity | null;
    regular: Activity[];
    date: string;
  } = {
    featured: null,
    regular: [],
    date: '',
  };

  async loadActivities(): Promise<void> {
    try {
      // Load the YAML file
      const asset = Asset.fromModule(require('../../../assets/activities.yaml'));
      await asset.downloadAsync();
      
      const response = await fetch(asset.localUri || asset.uri);
      const yamlText = await response.text();
      
      const data = yaml.load(yamlText) as ActivityData;
      this.activities = data.activities;
    } catch (error) {
      console.error('Failed to load activities:', error);
      // Fallback to sample data if YAML loading fails
      this.activities = this.getFallbackActivities();
    }
  }

  getDailyActivities(): { featured: Activity | null; regular: Activity[] } {
    const today = new Date().toDateString();
    
    // If we already have today's selection, return it
    if (this.dailySelection.date === today && this.dailySelection.featured) {
      return {
        featured: this.dailySelection.featured,
        regular: this.dailySelection.regular,
      };
    }

    // Generate new daily selection
    this.generateDailySelection();
    this.dailySelection.date = today;

    return {
      featured: this.dailySelection.featured,
      regular: this.dailySelection.regular,
    };
  }

  private generateDailySelection(): void {
    if (this.activities.length === 0) {
      return;
    }

    // Shuffle activities for randomness
    const shuffled = [...this.activities].sort(() => Math.random() - 0.5);
    
    // Select featured activity (preferably meditation or breathing)
    const priorityCategories = ['meditation', 'breathing'];
    let featured = shuffled.find(activity => 
      priorityCategories.includes(activity.category)
    ) || shuffled[0];

    // Select 3 regular activities from different categories
    const regular: Activity[] = [];
    const usedCategories = new Set([featured.category]);
    
    for (const activity of shuffled) {
      if (activity.id !== featured.id && 
          !usedCategories.has(activity.category) && 
          regular.length < 3) {
        regular.push(activity);
        usedCategories.add(activity.category);
      }
    }

    // If we need more activities and don't have enough categories, fill from any
    while (regular.length < 3 && regular.length < this.activities.length - 1) {
      const activity = shuffled.find(a => 
        a.id !== featured.id && 
        !regular.some(r => r.id === a.id)
      );
      if (activity) {
        regular.push(activity);
      } else {
        break;
      }
    }

    this.dailySelection.featured = featured;
    this.dailySelection.regular = regular;
  }

  getActivityById(id: string): Activity | undefined {
    return this.activities.find(activity => activity.id === id);
  }

  getAllActivities(): Activity[] {
    return this.activities;
  }

  private getFallbackActivities(): Activity[] {
    // Fallback activities in case YAML loading fails
    return [
      {
        id: "box-breathing",
        name: "Box Breathing",
        duration: "5 min",
        category: "breathing",
        difficulty: "beginner",
        icon: "air",
        instructions: "Inhale for 4, hold for 4, exhale for 4, hold for 4. Repeat this calming cycle.",
        description: "A simple breathing technique to reduce stress and anxiety",
        timer_duration: 300
      },
      {
        id: "morning-meditation",
        name: "Morning Meditation",
        duration: "10 min",
        category: "meditation",
        difficulty: "beginner",
        icon: "self-improvement",
        instructions: "Sit comfortably, close your eyes, and focus on your breath.",
        description: "Start your day with clarity and calm focus",
        timer_duration: 600
      },
      {
        id: "five-senses",
        name: "5-4-3-2-1 Grounding",
        duration: "5 min",
        category: "grounding",
        difficulty: "beginner",
        icon: "nature",
        instructions: "Name 5 things you see, 4 you touch, 3 you hear, 2 you smell, 1 you taste.",
        description: "Anchor yourself in the present moment",
        timer_duration: 300
      },
      {
        id: "gentle-stretching",
        name: "Gentle Stretching",
        duration: "12 min",
        category: "movement",
        difficulty: "easy",
        icon: "accessibility",
        instructions: "Gently stretch your neck, shoulders, arms, and back.",
        description: "Release physical tension and improve circulation",
        timer_duration: 720
      }
    ];
  }
}

export const activityService = new ActivityService();

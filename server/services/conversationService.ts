import { storage } from "../storage.js";
import { type Conversation, type Message, type InsertConversation, type InsertMessage } from "@shared/schema";

export class ConversationService {
  static async createConversation(data: InsertConversation): Promise<Conversation> {
    return await storage.createConversation(data);
  }

  static async getConversation(id: string): Promise<Conversation | undefined> {
    return await storage.getConversation(id);
  }

  static async getAllConversations(): Promise<Conversation[]> {
    return await storage.getAllConversations();
  }

  static async updateConversation(id: string, data: Partial<InsertConversation>): Promise<Conversation | undefined> {
    return await storage.updateConversation(id, data);
  }

  static async deleteConversation(id: string): Promise<boolean> {
    return await storage.deleteConversation(id);
  }

  static async addMessage(data: InsertMessage): Promise<Message> {
    return await storage.addMessage(data);
  }

  static async getMessages(conversationId: string): Promise<Message[]> {
    return await storage.getMessages(conversationId);
  }

  static async deleteMessage(id: string): Promise<boolean> {
    return await storage.deleteMessage(id);
  }

  static async updateMessage(id: string, data: Partial<InsertMessage>): Promise<Message | undefined> {
    return await storage.updateMessage(id, data);
  }

  static generateTitle(firstMessage: string): string {
    const words = firstMessage.trim().split(' ');
    const title = words.slice(0, 6).join(' ');
    return title.length > 50 ? title.slice(0, 47) + '...' : title;
  }
}

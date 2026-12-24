export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          chave: string
          publico: boolean
          updated_at: string
          valor: Json | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          publico?: boolean
          updated_at?: string
          valor?: Json | null
        }
        Update: {
          chave?: string
          publico?: boolean
          updated_at?: string
          valor?: Json | null
        }
        Relationships: []
      }
      consents: {
        Row: {
          aceito: boolean
          created_at: string
          finalidade: string
          id: string
          ip_hash: string | null
          order_id: string | null
          titular: string
          user_id: string | null
          versao_texto: string
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          aceito: boolean
          created_at?: string
          finalidade: string
          id?: string
          ip_hash?: string | null
          order_id?: string | null
          titular: string
          user_id?: string | null
          versao_texto: string
          visit_id?: string | null
        }
        Update: {
          aceito?: boolean
          created_at?: string
          finalidade?: string
          id?: string
          ip_hash?: string | null
          order_id?: string | null
          titular?: string
          user_id?: string | null
          versao_texto?: string
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consents_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consents_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "technical_visits"
            referencedColumns: ["id"]
          },
        ]
      }
      data_requests: {
        Row: {
          created_at: string
          detalhes: string | null
          id: string
          prazo: string
          protocolo: string
          resposta: string | null
          status: Database["public"]["Enums"]["data_request_status"]
          tipo: Database["public"]["Enums"]["data_request_type"]
          titular_contato: string
          titular_nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: string | null
          id?: string
          prazo?: string
          protocolo?: string
          resposta?: string | null
          status?: Database["public"]["Enums"]["data_request_status"]
          tipo: Database["public"]["Enums"]["data_request_type"]
          titular_contato: string
          titular_nome: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          detalhes?: string | null
          id?: string
          prazo?: string
          protocolo?: string
          resposta?: string | null
          status?: Database["public"]["Enums"]["data_request_status"]
          tipo?: Database["public"]["Enums"]["data_request_type"]
          titular_contato?: string
          titular_nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      dispatch_offers: {
        Row: {
          created_at: string
          distancia_km: number | null
          expires_at: string
          id: string
          mechanic_id: string
          order_id: string
          responded_at: string | null
          rodada: number
          status: Database["public"]["Enums"]["offer_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          distancia_km?: number | null
          expires_at?: string
          id?: string
          mechanic_id: string
          order_id: string
          responded_at?: string | null
          rodada?: number
          status?: Database["public"]["Enums"]["offer_status"]
        }
        Update: {
          created_at?: string
          distancia_km?: number | null
          expires_at?: string
          id?: string
          mechanic_id?: string
          order_id?: string
          responded_at?: string | null
          rodada?: number
          status?: Database["public"]["Enums"]["offer_status"]
        }
        Relationships: [
          {
            foreignKeyName: "dispatch_offers_mechanic_id_fkey"
            columns: ["mechanic_id"]
            isOneToOne: false
            referencedRelation: "mechanics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispatch_offers_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      mechanics: {
        Row: {
          categorias: string[]
          cpf: string | null
          created_at: string
          email: string | null
          equipamento: string | null
          foto_url: string | null
          id: string
          last_assigned_at: string | null
          lat: number | null
          lng: number | null
          nome: string
          rating_avg: number
          rating_count: number
          regiao: string | null
          status_cadastro: Database["public"]["Enums"]["mechanic_reg_status"]
          status_disponibilidade: Database["public"]["Enums"]["mechanic_availability"]
          telefone: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          categorias?: string[]
          cpf?: string | null
          created_at?: string
          email?: string | null
          equipamento?: string | null
          foto_url?: string | null
          id?: string
          last_assigned_at?: string | null
          lat?: number | null
          lng?: number | null
          nome: string
          rating_avg?: number
          rating_count?: number
          regiao?: string | null
          status_cadastro?: Database["public"]["Enums"]["mechanic_reg_status"]
          status_disponibilidade?: Database["public"]["Enums"]["mechanic_availability"]
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          categorias?: string[]
          cpf?: string | null
          created_at?: string
          email?: string | null
          equipamento?: string | null
          foto_url?: string | null
          id?: string
          last_assigned_at?: string | null
          lat?: number | null
          lng?: number | null
          nome?: string
          rating_avg?: number
          rating_count?: number
          regiao?: string | null
          status_cadastro?: Database["public"]["Enums"]["mechanic_reg_status"]
          status_disponibilidade?: Database["public"]["Enums"]["mechanic_availability"]
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      order_document_versions: {
        Row: {
          customer_strokes: NonNullable<Json>
          id: string
          mechanic_strokes: NonNullable<Json>
          order_id: string
          signed_at: string
          signed_by: string
          snapshot: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          customer_strokes: NonNullable<Json>
          id?: string
          mechanic_strokes: NonNullable<Json>
          order_id: string
          signed_at?: string
          signed_by: string
          snapshot: NonNullable<Json>
          version: number
        }
        Update: {
          customer_strokes?: NonNullable<Json>
          id?: string
          mechanic_strokes?: NonNullable<Json>
          order_id?: string
          signed_at?: string
          signed_by?: string
          snapshot?: NonNullable<Json>
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_document_versions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          ator: string | null
          created_at: string
          id: string
          order_id: string
          payload: NonNullable<Json>
          status_de: Database["public"]["Enums"]["order_status"] | null
          status_para: Database["public"]["Enums"]["order_status"] | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ator?: string | null
          created_at?: string
          id?: string
          order_id: string
          payload?: NonNullable<Json>
          status_de?: Database["public"]["Enums"]["order_status"] | null
          status_para?: Database["public"]["Enums"]["order_status"] | null
          tipo: string
        }
        Update: {
          ator?: string | null
          created_at?: string
          id?: string
          order_id?: string
          payload?: NonNullable<Json>
          status_de?: Database["public"]["Enums"]["order_status"] | null
          status_para?: Database["public"]["Enums"]["order_status"] | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          descricao: string
          detalhe: string | null
          id: string
          order_id: string
          quantidade: number
          service_id: string | null
          tipo: Database["public"]["Enums"]["order_item_kind"]
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao: string
          detalhe?: string | null
          id?: string
          order_id: string
          quantidade?: number
          service_id?: string | null
          tipo?: Database["public"]["Enums"]["order_item_kind"]
          valor_unitario?: number
        }
        Update: {
          created_at?: string
          descricao?: string
          detalhe?: string | null
          id?: string
          order_id?: string
          quantidade?: number
          service_id?: string | null
          tipo?: Database["public"]["Enums"]["order_item_kind"]
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      order_signatures: {
        Row: {
          customer_strokes: NonNullable<Json>
          mechanic_strokes: NonNullable<Json>
          order_id: string
          signed_at: string
        }
        ComputedFields: never
        Insert: {
          customer_strokes?: NonNullable<Json>
          mechanic_strokes?: NonNullable<Json>
          order_id: string
          signed_at?: string
        }
        Update: {
          customer_strokes?: NonNullable<Json>
          mechanic_strokes?: NonNullable<Json>
          order_id?: string
          signed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_signatures_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          aceito_em: string | null
          agendado_para: string | null
          ai_resumo: Json | null
          cep: string | null
          comprovante_path: string | null
          concluido_em: string | null
          created_at: string
          customer_nome: string
          customer_telefone: string
          customer_user_id: string | null
          desconto: number
          desconto_motivo: string | null
          descricao_problema: string | null
          dispatch_round: number
          endereco: string | null
          forma_pagamento: Database["public"]["Enums"]["payment_method"]
          fotos: string[]
          id: string
          lat: number | null
          lng: number | null
          mechanic_id: string | null
          modalidade: string
          numero: number
          public_token: string
          referencia: string | null
          status: Database["public"]["Enums"]["order_status"]
          status_pagamento: Database["public"]["Enums"]["payment_status"]
          subtotal: number
          token_expires_at: string
          total: number
          troco_para: number | null
          updated_at: string
          urgencia: Database["public"]["Enums"]["order_urgency"]
          veiculo: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string | null
          agendado_para?: string | null
          ai_resumo?: Json | null
          cep?: string | null
          comprovante_path?: string | null
          concluido_em?: string | null
          created_at?: string
          customer_nome: string
          customer_telefone: string
          customer_user_id?: string | null
          desconto?: number
          desconto_motivo?: string | null
          descricao_problema?: string | null
          dispatch_round?: number
          endereco?: string | null
          forma_pagamento?: Database["public"]["Enums"]["payment_method"]
          fotos?: string[]
          id?: string
          lat?: number | null
          lng?: number | null
          mechanic_id?: string | null
          modalidade?: string
          numero?: number
          public_token?: string
          referencia?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          status_pagamento?: Database["public"]["Enums"]["payment_status"]
          subtotal?: number
          token_expires_at?: string
          total?: number
          troco_para?: number | null
          updated_at?: string
          urgencia?: Database["public"]["Enums"]["order_urgency"]
          veiculo?: NonNullable<Json>
        }
        Update: {
          aceito_em?: string | null
          agendado_para?: string | null
          ai_resumo?: Json | null
          cep?: string | null
          comprovante_path?: string | null
          concluido_em?: string | null
          created_at?: string
          customer_nome?: string
          customer_telefone?: string
          customer_user_id?: string | null
          desconto?: number
          desconto_motivo?: string | null
          descricao_problema?: string | null
          dispatch_round?: number
          endereco?: string | null
          forma_pagamento?: Database["public"]["Enums"]["payment_method"]
          fotos?: string[]
          id?: string
          lat?: number | null
          lng?: number | null
          mechanic_id?: string | null
          modalidade?: string
          numero?: number
          public_token?: string
          referencia?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          status_pagamento?: Database["public"]["Enums"]["payment_status"]
          subtotal?: number
          token_expires_at?: string
          total?: number
          troco_para?: number | null
          updated_at?: string
          urgencia?: Database["public"]["Enums"]["order_urgency"]
          veiculo?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "orders_mechanic_id_fkey"
            columns: ["mechanic_id"]
            isOneToOne: false
            referencedRelation: "mechanics"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          nome: string | null
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          nome?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comentario: string | null
          created_at: string
          id: string
          mechanic_id: string | null
          nota: number
          order_id: string
        }
        ComputedFields: never
        Insert: {
          comentario?: string | null
          created_at?: string
          id?: string
          mechanic_id?: string | null
          nota: number
          order_id: string
        }
        Update: {
          comentario?: string | null
          created_at?: string
          id?: string
          mechanic_id?: string | null
          nota?: number
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_mechanic_id_fkey"
            columns: ["mechanic_id"]
            isOneToOne: false
            referencedRelation: "mechanics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      service_categories: {
        Row: {
          atendimento_externo: boolean
          ativo: boolean
          created_at: string
          descricao: string | null
          icone: string
          id: string
          nome: string
          ordem: number
          slug: string
          sob_orcamento: boolean
        }
        ComputedFields: never
        Insert: {
          atendimento_externo?: boolean
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          icone?: string
          id?: string
          nome: string
          ordem?: number
          slug: string
          sob_orcamento?: boolean
        }
        Update: {
          atendimento_externo?: boolean
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          icone?: string
          id?: string
          nome?: string
          ordem?: number
          slug?: string
          sob_orcamento?: boolean
        }
        Relationships: []
      }
      services: {
        Row: {
          ativo: boolean
          category_id: string
          created_at: string
          descricao: string | null
          estoque: number | null
          id: string
          imagem_url: string | null
          nome: string
          ordem: number
          permite_instalacao: boolean
          preco_base: number | null
          tipo: Database["public"]["Enums"]["item_kind"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          category_id: string
          created_at?: string
          descricao?: string | null
          estoque?: number | null
          id?: string
          imagem_url?: string | null
          nome: string
          ordem?: number
          permite_instalacao?: boolean
          preco_base?: number | null
          tipo?: Database["public"]["Enums"]["item_kind"]
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          category_id?: string
          created_at?: string
          descricao?: string | null
          estoque?: number | null
          id?: string
          imagem_url?: string | null
          nome?: string
          ordem?: number
          permite_instalacao?: boolean
          preco_base?: number | null
          tipo?: Database["public"]["Enums"]["item_kind"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      technical_visits: {
        Row: {
          cep: string | null
          created_at: string
          customer_nome: string
          customer_telefone: string
          customer_user_id: string | null
          descricao: string
          endereco: string | null
          fotos: string[]
          frequencia: string | null
          id: string
          inicio: string | null
          ja_foi_outro_mecanico: boolean | null
          janelas: NonNullable<Json>
          lat: number | null
          laudo: string | null
          lng: number | null
          local_visita: string
          mechanic_id: string | null
          orcamento: NonNullable<Json>
          orcamento_total: number | null
          order_id: string | null
          pode_rodar: string | null
          protocolo: string
          public_token: string
          resposta_cliente_em: string | null
          sintomas: string[]
          status: Database["public"]["Enums"]["visit_status"]
          token_expires_at: string
          updated_at: string
          valor_visita: number | null
          veiculo: NonNullable<Json>
          video: string | null
        }
        ComputedFields: never
        Insert: {
          cep?: string | null
          created_at?: string
          customer_nome: string
          customer_telefone: string
          customer_user_id?: string | null
          descricao: string
          endereco?: string | null
          fotos?: string[]
          frequencia?: string | null
          id?: string
          inicio?: string | null
          ja_foi_outro_mecanico?: boolean | null
          janelas?: NonNullable<Json>
          lat?: number | null
          laudo?: string | null
          lng?: number | null
          local_visita?: string
          mechanic_id?: string | null
          orcamento?: NonNullable<Json>
          orcamento_total?: number | null
          order_id?: string | null
          pode_rodar?: string | null
          protocolo?: string
          public_token?: string
          resposta_cliente_em?: string | null
          sintomas?: string[]
          status?: Database["public"]["Enums"]["visit_status"]
          token_expires_at?: string
          updated_at?: string
          valor_visita?: number | null
          veiculo?: NonNullable<Json>
          video?: string | null
        }
        Update: {
          cep?: string | null
          created_at?: string
          customer_nome?: string
          customer_telefone?: string
          customer_user_id?: string | null
          descricao?: string
          endereco?: string | null
          fotos?: string[]
          frequencia?: string | null
          id?: string
          inicio?: string | null
          ja_foi_outro_mecanico?: boolean | null
          janelas?: NonNullable<Json>
          lat?: number | null
          laudo?: string | null
          lng?: number | null
          local_visita?: string
          mechanic_id?: string | null
          orcamento?: NonNullable<Json>
          orcamento_total?: number | null
          order_id?: string | null
          pode_rodar?: string | null
          protocolo?: string
          public_token?: string
          resposta_cliente_em?: string | null
          sintomas?: string[]
          status?: Database["public"]["Enums"]["visit_status"]
          token_expires_at?: string
          updated_at?: string
          valor_visita?: number | null
          veiculo?: NonNullable<Json>
          video?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "technical_visits_mechanic_id_fkey"
            columns: ["mechanic_id"]
            isOneToOne: false
            referencedRelation: "mechanics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technical_visits_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_assign_order: {
        Args: { _mechanic_id: string; _order_id: string }
        Returns: undefined
      }
      admin_create_mechanic: {
        Args: {
          _email: string
          _equipamento?: string
          _nome: string
          _regiao?: string
          _telefone: string
        }
        Returns: string
      }
      admin_create_order: {
        Args: {
          _endereco: string
          _forma: Database["public"]["Enums"]["payment_method"]
          _nome: string
          _problema: string
          _telefone: string
          _total: number
          _veiculo: Json
        }
        Returns: string
      }
      admin_delete_mechanic: { Args: { _id: string }; Returns: undefined }
      admin_delete_order: { Args: { _id: string }; Returns: undefined }
      admin_set_mechanic_admin: {
        Args: { _is_admin: boolean; _mechanic_id: string }
        Returns: undefined
      }
      admin_set_mechanic_status: {
        Args: {
          _mechanic_id: string
          _status: Database["public"]["Enums"]["mechanic_reg_status"]
        }
        Returns: undefined
      }
      admin_update_mechanic: {
        Args: {
          _email: string
          _equipamento: string
          _id: string
          _nome: string
          _regiao: string
          _telefone: string
        }
        Returns: undefined
      }
      claim_my_mechanic: { Args: Record<PropertyKey, never>; Returns: string }
      count_available_mechanics: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      current_mechanic_id: { Args: Record<PropertyKey, never>; Returns: string }
      dispatch_order: { Args: { _order_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      haversine_km: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      is_primary_admin: { Args: { _user_id: string }; Returns: boolean }
      os_content: { Args: { _snapshot: Json }; Returns: Json }
      os_snapshot: { Args: { _order_id: string }; Returns: Json }
      process_order_dispatch: {
        Args: { _order_id: string }
        Returns: undefined
      }
      purge_old_personal_data: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      respond_offer: {
        Args: { _accept: boolean; _offer_id: string }
        Returns: string
      }
      set_my_availability: {
        Args: {
          _lat?: number
          _lng?: number
          _status: Database["public"]["Enums"]["mechanic_availability"]
        }
        Returns: undefined
      }
      valid_os_strokes: { Args: { _strokes: Json }; Returns: boolean }
    }
    Enums: {
      app_role: "cliente" | "mecanico" | "admin"
      data_request_status: "aberta" | "em_andamento" | "concluida" | "negada"
      data_request_type:
        | "confirmacao"
        | "acesso"
        | "correcao"
        | "anonimizacao"
        | "exclusao"
        | "portabilidade"
        | "revogacao"
      item_kind: "produto" | "servico"
      mechanic_availability: "online" | "ocupado" | "offline"
      mechanic_reg_status: "pendente" | "aprovado" | "reprovado" | "bloqueado"
      offer_status: "pendente" | "aceita" | "recusada" | "expirada"
      order_item_kind: "catalogo" | "avulso" | "locomocao" | "instalacao"
      order_status:
        | "solicitado"
        | "procurando"
        | "aceito"
        | "a_caminho"
        | "no_local"
        | "em_atendimento"
        | "concluido"
        | "cancelado"
        | "fila_admin"
      order_urgency: "imediato" | "agendado"
      payment_method: "pix" | "cartao_local" | "dinheiro_local"
      payment_status:
        | "pendente"
        | "aguardando_confirmacao"
        | "pago"
        | "cancelado"
      visit_status:
        | "recebida"
        | "em_triagem"
        | "agendada"
        | "visita_realizada"
        | "orcamento_enviado"
        | "aprovado"
        | "recusado"
        | "em_execucao"
        | "cancelada"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["cliente", "mecanico", "admin"],
      data_request_status: ["aberta", "em_andamento", "concluida", "negada"],
      data_request_type: [
        "confirmacao",
        "acesso",
        "correcao",
        "anonimizacao",
        "exclusao",
        "portabilidade",
        "revogacao",
      ],
      item_kind: ["produto", "servico"],
      mechanic_availability: ["online", "ocupado", "offline"],
      mechanic_reg_status: ["pendente", "aprovado", "reprovado", "bloqueado"],
      offer_status: ["pendente", "aceita", "recusada", "expirada"],
      order_item_kind: ["catalogo", "avulso", "locomocao", "instalacao"],
      order_status: [
        "solicitado",
        "procurando",
        "aceito",
        "a_caminho",
        "no_local",
        "em_atendimento",
        "concluido",
        "cancelado",
        "fila_admin",
      ],
      order_urgency: ["imediato", "agendado"],
      payment_method: ["pix", "cartao_local", "dinheiro_local"],
      payment_status: [
        "pendente",
        "aguardando_confirmacao",
        "pago",
        "cancelado",
      ],
      visit_status: [
        "recebida",
        "em_triagem",
        "agendada",
        "visita_realizada",
        "orcamento_enviado",
        "aprovado",
        "recusado",
        "em_execucao",
        "cancelada",
      ],
    },
  },
} as const

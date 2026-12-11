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
      acces_livreurs: {
        Row: {
          derniere_connexion: string | null
          essais_restants: number
          id: string
          pin_defini_at: string | null
        }
        Insert: {
          derniere_connexion?: string | null
          essais_restants?: number
          id: string
          pin_defini_at?: string | null
        }
        Update: {
          derniere_connexion?: string | null
          essais_restants?: number
          id?: string
          pin_defini_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "acces_livreurs_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "livreurs"
            referencedColumns: ["id"]
          },
        ]
      }
      adresses: {
        Row: {
          created_at: string
          id: string
          libelle: string
          par_defaut: boolean
          quartier: string
          repere: string | null
          user_id: string
          zone_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          libelle: string
          par_defaut?: boolean
          quartier: string
          repere?: string | null
          user_id: string
          zone_id: string
        }
        Update: {
          created_at?: string
          id?: string
          libelle?: string
          par_defaut?: boolean
          quartier?: string
          repere?: string | null
          user_id?: string
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "adresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profils"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adresses_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "zones_livraison"
            referencedColumns: ["id"]
          },
        ]
      }
      avis: {
        Row: {
          auteur_nom: string
          commande_id: string | null
          created_at: string
          id: string
          note: number
          plat: string | null
          publie: boolean
          quartier: string | null
          texte: string | null
          user_id: string | null
        }
        Insert: {
          auteur_nom: string
          commande_id?: string | null
          created_at?: string
          id?: string
          note: number
          plat?: string | null
          publie?: boolean
          quartier?: string | null
          texte?: string | null
          user_id?: string | null
        }
        Update: {
          auteur_nom?: string
          commande_id?: string | null
          created_at?: string
          id?: string
          note?: number
          plat?: string | null
          publie?: boolean
          quartier?: string | null
          texte?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "avis_commande_id_fkey"
            columns: ["commande_id"]
            isOneToOne: true
            referencedRelation: "commandes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avis_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profils"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          accepte_sauces: boolean
          accepte_supplements: boolean
          accroche: string | null
          active: boolean
          id: string
          nom: string
          ordre: number
          photo: string | null
        }
        Insert: {
          accepte_sauces?: boolean
          accepte_supplements?: boolean
          accroche?: string | null
          active?: boolean
          id: string
          nom: string
          ordre?: number
          photo?: string | null
        }
        Update: {
          accepte_sauces?: boolean
          accepte_supplements?: boolean
          accroche?: string | null
          active?: boolean
          id?: string
          nom?: string
          ordre?: number
          photo?: string | null
        }
        Relationships: []
      }
      commande_historique: {
        Row: {
          commande_id: string
          created_at: string
          id: number
          par: string | null
          statut: Database["public"]["Enums"]["statut_commande"]
        }
        Insert: {
          commande_id: string
          created_at?: string
          id?: never
          par?: string | null
          statut: Database["public"]["Enums"]["statut_commande"]
        }
        Update: {
          commande_id?: string
          created_at?: string
          id?: never
          par?: string | null
          statut?: Database["public"]["Enums"]["statut_commande"]
        }
        Relationships: [
          {
            foreignKeyName: "commande_historique_commande_id_fkey"
            columns: ["commande_id"]
            isOneToOne: false
            referencedRelation: "commandes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commande_historique_par_fkey"
            columns: ["par"]
            isOneToOne: false
            referencedRelation: "profils"
            referencedColumns: ["id"]
          },
        ]
      }
      commande_lignes: {
        Row: {
          commande_id: string
          id: string
          nom: string
          options_texte: string | null
          prix_unitaire: number
          produit_id: string | null
          quantite: number
          selection: Json
          total: number
        }
        Insert: {
          commande_id: string
          id?: string
          nom: string
          options_texte?: string | null
          prix_unitaire: number
          produit_id?: string | null
          quantite: number
          selection?: Json
          total: number
        }
        Update: {
          commande_id?: string
          id?: string
          nom?: string
          options_texte?: string | null
          prix_unitaire?: number
          produit_id?: string | null
          quantite?: number
          selection?: Json
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "commande_lignes_commande_id_fkey"
            columns: ["commande_id"]
            isOneToOne: false
            referencedRelation: "commandes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commande_lignes_produit_id_fkey"
            columns: ["produit_id"]
            isOneToOne: false
            referencedRelation: "produits"
            referencedColumns: ["id"]
          },
        ]
      }
      commandes: {
        Row: {
          client_nom: string
          client_telephone: string
          created_at: string
          en_route_at: string | null
          especes_recues: number | null
          frais_livraison: number
          id: string
          livreur_id: string | null
          mode: Database["public"]["Enums"]["mode_commande"]
          motif_annulation: string | null
          numero: number
          paiement_moyen: Database["public"]["Enums"]["moyen_paiement"]
          paiement_statut: Database["public"]["Enums"]["statut_paiement"]
          programmee_pour: string | null
          promo_code: string | null
          quartier: string | null
          recuperee_at: string | null
          remise: number
          repere: string | null
          sous_total: number
          statut: Database["public"]["Enums"]["statut_commande"]
          suivi_token: string
          total: number
          updated_at: string
          user_id: string | null
          zone_id: string | null
        }
        Insert: {
          client_nom: string
          client_telephone: string
          created_at?: string
          en_route_at?: string | null
          especes_recues?: number | null
          frais_livraison?: number
          id?: string
          livreur_id?: string | null
          mode: Database["public"]["Enums"]["mode_commande"]
          motif_annulation?: string | null
          numero?: number
          paiement_moyen: Database["public"]["Enums"]["moyen_paiement"]
          paiement_statut?: Database["public"]["Enums"]["statut_paiement"]
          programmee_pour?: string | null
          promo_code?: string | null
          quartier?: string | null
          recuperee_at?: string | null
          remise?: number
          repere?: string | null
          sous_total: number
          statut?: Database["public"]["Enums"]["statut_commande"]
          suivi_token?: string
          total: number
          updated_at?: string
          user_id?: string | null
          zone_id?: string | null
        }
        Update: {
          client_nom?: string
          client_telephone?: string
          created_at?: string
          en_route_at?: string | null
          especes_recues?: number | null
          frais_livraison?: number
          id?: string
          livreur_id?: string | null
          mode?: Database["public"]["Enums"]["mode_commande"]
          motif_annulation?: string | null
          numero?: number
          paiement_moyen?: Database["public"]["Enums"]["moyen_paiement"]
          paiement_statut?: Database["public"]["Enums"]["statut_paiement"]
          programmee_pour?: string | null
          promo_code?: string | null
          quartier?: string | null
          recuperee_at?: string | null
          remise?: number
          repere?: string | null
          sous_total?: number
          statut?: Database["public"]["Enums"]["statut_commande"]
          suivi_token?: string
          total?: number
          updated_at?: string
          user_id?: string | null
          zone_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commandes_livreur_id_fkey"
            columns: ["livreur_id"]
            isOneToOne: false
            referencedRelation: "livreurs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commandes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profils"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commandes_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "zones_livraison"
            referencedColumns: ["id"]
          },
        ]
      }
      favoris: {
        Row: {
          created_at: string
          produit_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          produit_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          produit_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favoris_produit_id_fkey"
            columns: ["produit_id"]
            isOneToOne: false
            referencedRelation: "produits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favoris_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profils"
            referencedColumns: ["id"]
          },
        ]
      }
      horaires: {
        Row: {
          ferme: boolean
          fermeture: string
          jour: number
          ouverture: string
        }
        Insert: {
          ferme?: boolean
          fermeture: string
          jour: number
          ouverture: string
        }
        Update: {
          ferme?: boolean
          fermeture?: string
          jour?: number
          ouverture?: string
        }
        Relationships: []
      }
      livraison_problemes: {
        Row: {
          commande_id: string
          created_at: string
          id: number
          livreur_id: string | null
          motif: Database["public"]["Enums"]["motif_probleme"]
          note: string | null
          traite: boolean
        }
        Insert: {
          commande_id: string
          created_at?: string
          id?: never
          livreur_id?: string | null
          motif: Database["public"]["Enums"]["motif_probleme"]
          note?: string | null
          traite?: boolean
        }
        Update: {
          commande_id?: string
          created_at?: string
          id?: never
          livreur_id?: string | null
          motif?: Database["public"]["Enums"]["motif_probleme"]
          note?: string | null
          traite?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "livraison_problemes_commande_id_fkey"
            columns: ["commande_id"]
            isOneToOne: false
            referencedRelation: "commandes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livraison_problemes_livreur_id_fkey"
            columns: ["livreur_id"]
            isOneToOne: false
            referencedRelation: "livreurs"
            referencedColumns: ["id"]
          },
        ]
      }
      livreurs: {
        Row: {
          id: string
          statut: Database["public"]["Enums"]["statut_livreur"]
          updated_at: string
        }
        Insert: {
          id: string
          statut?: Database["public"]["Enums"]["statut_livreur"]
          updated_at?: string
        }
        Update: {
          id?: string
          statut?: Database["public"]["Enums"]["statut_livreur"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "livreurs_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profils"
            referencedColumns: ["id"]
          },
        ]
      }
      messages_contact: {
        Row: {
          created_at: string
          id: string
          message: string
          nom: string
          telephone: string
          traite: boolean
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          nom: string
          telephone: string
          traite?: boolean
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          nom?: string
          telephone?: string
          traite?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      paiements: {
        Row: {
          commande_id: string
          created_at: string
          donnees: Json
          fournisseur: string | null
          id: string
          montant: number
          moyen: Database["public"]["Enums"]["moyen_paiement"]
          reference: string | null
          statut: Database["public"]["Enums"]["statut_paiement"]
          updated_at: string
        }
        Insert: {
          commande_id: string
          created_at?: string
          donnees?: Json
          fournisseur?: string | null
          id?: string
          montant: number
          moyen: Database["public"]["Enums"]["moyen_paiement"]
          reference?: string | null
          statut?: Database["public"]["Enums"]["statut_paiement"]
          updated_at?: string
        }
        Update: {
          commande_id?: string
          created_at?: string
          donnees?: Json
          fournisseur?: string | null
          id?: string
          montant?: number
          moyen?: Database["public"]["Enums"]["moyen_paiement"]
          reference?: string | null
          statut?: Database["public"]["Enums"]["statut_paiement"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "paiements_commande_id_fkey"
            columns: ["commande_id"]
            isOneToOne: false
            referencedRelation: "commandes"
            referencedColumns: ["id"]
          },
        ]
      }
      produit_options: {
        Row: {
          groupe: string
          nom: string
          position: number
          prix_sup: number
          produit_id: string
        }
        Insert: {
          groupe: string
          nom: string
          position: number
          prix_sup?: number
          produit_id: string
        }
        Update: {
          groupe?: string
          nom?: string
          position?: number
          prix_sup?: number
          produit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "produit_options_produit_id_fkey"
            columns: ["produit_id"]
            isOneToOne: false
            referencedRelation: "produits"
            referencedColumns: ["id"]
          },
        ]
      }
      produits: {
        Row: {
          actif: boolean
          allergenes: string[]
          categorie_id: string
          description: string | null
          disponible: boolean
          id: string
          ingredients: string[]
          kcal: number | null
          nom: string
          ordre: number
          photo: string | null
          piquant: number
          prix: number
          prix_barre: number | null
          signature: boolean
          sticker: string | null
          updated_at: string
        }
        Insert: {
          actif?: boolean
          allergenes?: string[]
          categorie_id: string
          description?: string | null
          disponible?: boolean
          id: string
          ingredients?: string[]
          kcal?: number | null
          nom: string
          ordre?: number
          photo?: string | null
          piquant?: number
          prix: number
          prix_barre?: number | null
          signature?: boolean
          sticker?: string | null
          updated_at?: string
        }
        Update: {
          actif?: boolean
          allergenes?: string[]
          categorie_id?: string
          description?: string | null
          disponible?: boolean
          id?: string
          ingredients?: string[]
          kcal?: number | null
          nom?: string
          ordre?: number
          photo?: string | null
          piquant?: number
          prix?: number
          prix_barre?: number | null
          signature?: boolean
          sticker?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produits_categorie_id_fkey"
            columns: ["categorie_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profils: {
        Row: {
          actif: boolean
          created_at: string
          email: string | null
          id: string
          nom: string | null
          prenom: string | null
          promos_sms: boolean
          role: Database["public"]["Enums"]["role_utilisateur"]
          telephone: string | null
          updated_at: string
        }
        Insert: {
          actif?: boolean
          created_at?: string
          email?: string | null
          id: string
          nom?: string | null
          prenom?: string | null
          promos_sms?: boolean
          role?: Database["public"]["Enums"]["role_utilisateur"]
          telephone?: string | null
          updated_at?: string
        }
        Update: {
          actif?: boolean
          created_at?: string
          email?: string | null
          id?: string
          nom?: string | null
          prenom?: string | null
          promos_sms?: boolean
          role?: Database["public"]["Enums"]["role_utilisateur"]
          telephone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          active: boolean
          code: string | null
          condition: string | null
          debut: string | null
          fin: string | null
          id: string
          jours: number[]
          minimum: number
          produit_id: string | null
          titre: string
          type: Database["public"]["Enums"]["type_promo"]
          une_fois_par_compte: boolean
          valeur: number
        }
        Insert: {
          active?: boolean
          code?: string | null
          condition?: string | null
          debut?: string | null
          fin?: string | null
          id?: string
          jours?: number[]
          minimum?: number
          produit_id?: string | null
          titre: string
          type: Database["public"]["Enums"]["type_promo"]
          une_fois_par_compte?: boolean
          valeur?: number
        }
        Update: {
          active?: boolean
          code?: string | null
          condition?: string | null
          debut?: string | null
          fin?: string | null
          id?: string
          jours?: number[]
          minimum?: number
          produit_id?: string | null
          titre?: string
          type?: Database["public"]["Enums"]["type_promo"]
          une_fois_par_compte?: boolean
          valeur?: number
        }
        Relationships: [
          {
            foreignKeyName: "promotions_produit_id_fkey"
            columns: ["produit_id"]
            isOneToOne: false
            referencedRelation: "produits"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant: {
        Row: {
          accroche: string | null
          adresse: string
          email: string | null
          fermeture_temporaire: boolean
          id: number
          livraison_offerte_des: number
          message_fermeture: string | null
          minimum_livraison: number
          nom: string
          reseaux: Json
          sauces_offertes: number
          telephone: string
          temps_preparation_minutes: number
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          accroche?: string | null
          adresse: string
          email?: string | null
          fermeture_temporaire?: boolean
          id?: number
          livraison_offerte_des?: number
          message_fermeture?: string | null
          minimum_livraison?: number
          nom: string
          reseaux?: Json
          sauces_offertes?: number
          telephone: string
          temps_preparation_minutes?: number
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          accroche?: string | null
          adresse?: string
          email?: string | null
          fermeture_temporaire?: boolean
          id?: number
          livraison_offerte_des?: number
          message_fermeture?: string | null
          minimum_livraison?: number
          nom?: string
          reseaux?: Json
          sauces_offertes?: number
          telephone?: string
          temps_preparation_minutes?: number
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      sauces: {
        Row: {
          disponible: boolean
          id: string
          nom: string
          ordre: number
          piquant: number
          prix: number
        }
        Insert: {
          disponible?: boolean
          id: string
          nom: string
          ordre?: number
          piquant?: number
          prix?: number
        }
        Update: {
          disponible?: boolean
          id?: string
          nom?: string
          ordre?: number
          piquant?: number
          prix?: number
        }
        Relationships: []
      }
      supplements: {
        Row: {
          disponible: boolean
          id: string
          nom: string
          ordre: number
          prix: number
        }
        Insert: {
          disponible?: boolean
          id: string
          nom: string
          ordre?: number
          prix: number
        }
        Update: {
          disponible?: boolean
          id?: string
          nom?: string
          ordre?: number
          prix?: number
        }
        Relationships: []
      }
      zones_livraison: {
        Row: {
          active: boolean
          delai_max: number
          delai_min: number
          frais: number
          id: string
          nom: string
          ordre: number
        }
        Insert: {
          active?: boolean
          delai_max: number
          delai_min: number
          frais: number
          id: string
          nom: string
          ordre?: number
        }
        Update: {
          active?: boolean
          delai_max?: number
          delai_min?: number
          frais?: number
          id?: string
          nom?: string
          ordre?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      a_role: {
        Args: { roles: Database["public"]["Enums"]["role_utilisateur"][] }
        Returns: boolean
      }
      annulee_par_restaurant: {
        Args: { c: Database["public"]["Tables"]["commandes"]["Row"] }
        Returns: boolean
      }
      attribuer_livreur: {
        Args: { p_commande: string; p_livreur: string }
        Returns: undefined
      }
      changer_disponibilite: {
        Args: { p_disponible: boolean; p_produit: string }
        Returns: undefined
      }
      changer_statut_commande: {
        Args: {
          p_commande: string
          p_motif?: string
          p_statut: Database["public"]["Enums"]["statut_commande"]
        }
        Returns: undefined
      }
      clients_admin: {
        Args: never
        Returns: {
          actif: boolean
          commandes: number
          created_at: string
          derniere: string
          email: string
          id: string
          nom: string
          prenom: string
          promos_sms: boolean
          telephone: string
          total: number
        }[]
      }
      commande_comptee: {
        Args: { c: Database["public"]["Tables"]["commandes"]["Row"] }
        Returns: boolean
      }
      consommer_essai_livreur: { Args: { p_id: string }; Returns: number }
      enregistrer_produit: {
        Args: {
          p_nouveau: boolean
          p_produit: Json
          p_tailles: Json
          p_viandes: string[]
        }
        Returns: string
      }
      equipe_admin: {
        Args: never
        Returns: {
          actif: boolean
          created_at: string
          derniere_connexion: string
          email: string
          id: string
          nom: string
          prenom: string
          role: Database["public"]["Enums"]["role_utilisateur"]
          telephone: string
        }[]
      }
      est_ouvert: { Args: { a?: string }; Returns: boolean }
      etape_livreur: {
        Args: { p_commande: string; p_especes?: number; p_etape: string }
        Returns: undefined
      }
      fcfa: { Args: { n: number }; Returns: string }
      livreurs_equipe: {
        Args: never
        Returns: {
          courses: number
          id: string
          nom: string
          statut: Database["public"]["Enums"]["statut_livreur"]
          telephone: string
        }[]
      }
      ordonner_categories: { Args: { p_ids: string[] }; Returns: undefined }
      passer_commande: {
        Args: { p_panier: Json; p_user?: string }
        Returns: {
          commande_id: string
          numero: number
          suivi_token: string
          total: number
        }[]
      }
      rapport_ventes: {
        Args: { p_debut: string; p_fin: string }
        Returns: Json
      }
      reinitialiser_essais_livreur: {
        Args: { p_id: string }
        Returns: undefined
      }
      signaler_probleme: {
        Args: {
          p_commande: string
          p_motif: Database["public"]["Enums"]["motif_probleme"]
          p_note?: string
        }
        Returns: undefined
      }
      suivi_commande: { Args: { p_token: string }; Returns: Json }
      tableau_de_bord: { Args: { p_maintenant?: string }; Returns: Json }
      tel_normalise: { Args: { t: string }; Returns: string }
      usages_promos: {
        Args: never
        Returns: {
          code: string
          utilisations: number
        }[]
      }
    }
    Enums: {
      mode_commande: "livraison" | "retrait"
      motif_probleme:
        | "injoignable"
        | "adresse_introuvable"
        | "client_absent"
        | "refus_client"
        | "autre"
      moyen_paiement:
        | "orange_money"
        | "mtn_momo"
        | "moov_money"
        | "wave"
        | "carte"
        | "especes"
      role_utilisateur: "client" | "admin" | "gerant" | "cuisine" | "livreur"
      statut_commande:
        | "nouvelle"
        | "acceptee"
        | "preparation"
        | "prete"
        | "livraison"
        | "livree"
        | "annulee"
      statut_livreur: "disponible" | "en_course" | "hors_service"
      statut_paiement: "en_attente" | "reussi" | "echoue" | "rembourse"
      type_promo: "pourcentage" | "prix_fixe" | "livraison" | "menu"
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
      mode_commande: ["livraison", "retrait"],
      motif_probleme: [
        "injoignable",
        "adresse_introuvable",
        "client_absent",
        "refus_client",
        "autre",
      ],
      moyen_paiement: [
        "orange_money",
        "mtn_momo",
        "moov_money",
        "wave",
        "carte",
        "especes",
      ],
      role_utilisateur: ["client", "admin", "gerant", "cuisine", "livreur"],
      statut_commande: [
        "nouvelle",
        "acceptee",
        "preparation",
        "prete",
        "livraison",
        "livree",
        "annulee",
      ],
      statut_livreur: ["disponible", "en_course", "hors_service"],
      statut_paiement: ["en_attente", "reussi", "echoue", "rembourse"],
      type_promo: ["pourcentage", "prix_fixe", "livraison", "menu"],
    },
  },
} as const

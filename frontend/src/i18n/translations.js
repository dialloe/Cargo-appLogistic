export const translations = {
  fr: {
    appTitle: 'App Cargo Logistic',
    freightSubtitle: 'Fret Maritime',
    loginTitle: 'Connexion',
    loginSubtitlePrefix: 'Accédez à',
    loginSubtitleSuffix: 'avec votre compte',
    identifierLabel: 'Identifiant ou E-mail',
    identifierPlaceholder: 'ex: admin@exemple.com',
    passwordLabel: 'Mot de passe',
    showPassword: 'Afficher',
    hidePassword: 'Masquer',
    loginButton: 'Se connecter',
    loginLoading: 'Vérification en cours...',
    logoutButton: 'Déconnexion',
    loading: 'Chargement...',
    noRecords: 'Aucun enregistrement.',
    actions: 'Actions',
    addButton: 'Ajouter',
    updateButton: 'Mettre à jour',
    cancelButton: 'Annuler',
    editButton: 'Modifier',
    deleteButton: 'Supprimer',
    createdMsg: 'Enregistrement créé.',
    updatedMsg: 'Enregistrement mis à jour.',
    deletedMsg: 'Enregistrement supprimé.',

    admin: {
      navLabel: 'Administration',
      title: 'Administration — Cargo Hub',
      brandingSection: 'Identité & Logo',
      appTitleLabel: 'Titre de l’application (appTitle)',
      freightSubtitleLabel: 'Sous-titre fret (freightSubtitle)',
      logoLabel: 'Logo (PNG, JPG, SVG, WebP — max 2 Mo)',
      removeLogo: 'Retirer le logo',
      saveSettings: 'Enregistrer les paramètres',
      settingsSaved: 'Paramètres enregistrés.',
      usersSection: 'Utilisateurs & Rôles (Identity)',
      createUserTitle: 'Créer un utilisateur',
      usernameLabel: 'Nom d’utilisateur',
      emailLabel: 'Adresse e-mail',
      passwordLabel: 'Mot de passe temporaire',
      roleLabel: 'Rôle',
      createUserButton: 'Créer l’utilisateur',
      userCreated: 'Utilisateur créé et rôle affecté.',
      usersListTitle: 'Utilisateurs existants',
      noUsers: 'Aucun utilisateur trouvé.',
      changeRole: 'Mettre à jour le rôle',
      roleUpdated: 'Rôle mis à jour.',
      invalidFileType: 'Format non supporté (PNG, JPG, SVG ou WebP uniquement).',
      fileTooLarge: 'Le logo dépasse la taille maximale de 2 Mo.'
    },
    // Dans fr.admin
    roleLabels: {
      Admin: 'Administrateur',
      Manager: 'Manager',
      Warehouse: 'Entrepôt',
      Secretary: 'Secrétariat',
      Agent: 'Agent'
    },
    entities: {
      assignes: {
        title: 'Transitaires',
        fields: {
          CodeNif: 'Code NIF',
          Identifier: 'Identifiant',
          Surname: 'Nom',
          Firstname: 'Prénom',
          Address: 'Adresse',
          Tel: 'Téléphone',
          SecondaryTel: 'Tél. secondaire'
        }
      },
      warehouses: {
        title: 'Gestion Entrepôt',
        fields: {
          RECEIPTNUMBER: 'N° reçu',
          DATERECEPTION: 'Date de réception',
          CUSTOMERNAME: 'Nom client',
          CUSTOMERTEL: 'Tél. client',
          SUPPLIERTEL: 'Tél. fournisseur',
          DESCRIPTION: 'Description',
          QUANTITY: 'Quantité',
          UNIT: 'Unité',
          LOCATION: 'Emplacement',
          TYPEPACKED: 'Type de colisage',
          STATUS: 'Statut',
          DESTINATION: 'Destination' ,
          OBSERVATION: 'Observation'
        }
      },
      warehouseArchives: {
        title: 'Archives Entrepôts',
        fields: {
          RECEIPTNUMBER: 'N° de reçu',
          DATERECEPTION: 'Date de réception',
          CUSTOMERNAME: 'Nom client',
          CUSTOMERTEL: 'Tél. client',
          SUPPLIERTEL: 'Tél. fournisseur',
          DESCRIPTION: 'Description',
          QUANTITY: 'Quantité',
          UNIT: 'Unité',
          LOCATION: 'Emplacement',
          TYPEPACKED: 'Type de colisage',
          STATUS: 'Statut',          
          DESTINATION: 'Destination',
          OBSERVATION: 'Observation'
        }
      },
      shipps: {
        title: 'Expéditions',
        fields: {
          RECEIPTNUMBER: 'N° de reçu',
          CTNNUMBER: 'N° de conteneur',
          QTE: 'Quantité',
          UNIT: 'Unité',
          STATUS: 'Statut',
          VALUE: 'Valeur',
          TYPEPACKED: 'Type de colisage',
          COMMENT: 'Commentaire',
          CUSTOMERNAME: 'Nom client',
          CUSTOMERTEL: 'Tél. client',
          DESCRIPTION: 'Description'
        }
      },
      dyfCashregisters: {
        title: 'Caisses',
        fields: {
          Label: 'Libellé',
          Balance: 'Solde',
          Currency: 'Devise',
          Status: 'Statut'
        }
      }
    }
  },
  en: {
    appTitle: 'Cargo App Logistic',
    freightSubtitle: 'Ocean Freight',
    loginTitle: 'Sign In',
    loginSubtitlePrefix: 'Access',
    loginSubtitleSuffix: 'with your account',
    identifierLabel: 'Username or Email',
    identifierPlaceholder: 'e.g. admin@example.com',
    passwordLabel: 'Password',
    showPassword: 'Show',
    hidePassword: 'Hide',
    loginButton: 'Sign in',
    loginLoading: 'Signing in...',
    logoutButton: 'Sign out',
    loading: 'Loading...',
    noRecords: 'No records found.',
    actions: 'Actions',
    addButton: 'Add',
    updateButton: 'Update',
    cancelButton: 'Cancel',
    editButton: 'Edit',
    deleteButton: 'Delete',
    createdMsg: 'Record created.',
    updatedMsg: 'Record updated.',
    deletedMsg: 'Record deleted.',
    admin: {
          navLabel: 'Administration',
          title: 'Administration — Cargo Hub',
          brandingSection: 'Branding & Logo',
          appTitleLabel: 'Application title (appTitle)',
          freightSubtitleLabel: 'Freight subtitle (freightSubtitle)',
          logoLabel: 'Logo (PNG, JPG, SVG, WebP — max 2 MB)',
          removeLogo: 'Remove logo',
          saveSettings: 'Save settings',
          settingsSaved: 'Settings saved.',
          usersSection: 'Users & Roles (Identity)',
          createUserTitle: 'Create user',
          usernameLabel: 'Username',
          emailLabel: 'Email address',
          passwordLabel: 'Temporary password',
          roleLabel: 'Role',
          createUserButton: 'Create user',
          userCreated: 'User created and role assigned.',
          usersListTitle: 'Existing users',
          noUsers: 'No users found.',
          changeRole: 'Update role',
          roleUpdated: 'Role updated.',
          invalidFileType: 'Unsupported format (PNG, JPG, SVG, or WebP only).',
          fileTooLarge: 'Logo exceeds the 2 MB size limit.'
        },// Dans en.admin
      roleLabels: {
        Admin: 'Administrator',
        Manager: 'Manager',
        Warehouse: 'Warehouse',
        Secretary: 'Secretary',
        Agent: 'Agent'
      },
          entities: {
      assignes: {
        title: 'Assignees (Assigne)',
        fields: {
          CodeNif: 'Tax / NIF Code',
          Identifier: 'Identifier',
          Surname: 'Last Name',
          Firstname: 'First Name',
          Address: 'Address',
          Tel: 'Phone',
          SecondaryTel: 'Secondary Phone'
        }
      },
      warehouses: {
        title: 'Warehouse Management',
        fields: {
          RECEIPTNUMBER: 'Receipt Number',
          DATERECEPTION: 'Reception Date',
          CUSTOMERNAME: 'Customer Name',
          CUSTOMERTEL: 'Customer Phone',
          SUPPLIERTEL: 'Supplier Phone',
          DESCRIPTION: 'Description',
          QUANTITY: 'Quantity',
          UNIT: 'Unit',
          LOCATION: 'Location',
          TYPEPACKED: 'Packing Type',
          STATUS: 'Status',
          DESTINATION: 'Destination',
          OBSERVATION: 'Observation'
        }
      },
      warehouseArchives: {
        title: 'Warehouse Archives',
        fields: {
          RECEIPTNUMBER: 'Receipt Number',
          DATERECEPTION: 'Reception Date',
          CUSTOMERNAME: 'Customer Name',
          CUSTOMERTEL: 'Customer Phone',
          SUPPLIERTEL: 'Supplier Phone',
          DESCRIPTION: 'Description',
          QUANTITY: 'Quantity',
          UNIT: 'Unit',
          LOCATION: 'Location',
          TYPEPACKED: 'Packing Type',
          STATUS: 'Status',
          DESTINATION: 'Destination',
          OBSERVATION: 'Observation'
        }
      },
      shipps: {
        title: 'Shipments',
        fields: {
          RECEIPTNUMBER: 'Receipt Number',
          CTNNUMBER: 'Container Number',
          QTE: 'Quantity',
          UNIT: 'Unit',
          STATUS: 'Status',
          VALUE: 'Value',
          TYPEPACKED: 'Packing Type',
          COMMENT: 'Comment',
          CUSTOMERNAME: 'Customer Name',
          CUSTOMERTEL: 'Customer Phone',
          DESCRIPTION: 'Description'
        }
      },
      dyfCashregisters: {
        title: 'Cash Registers',
        fields: {
          Label: 'Label',
          Balance: 'Balance',
          Currency: 'Currency',
          Status: 'Status'
        }
      }
    }
  }
};
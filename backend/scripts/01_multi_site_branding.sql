USE [WebApplicationTrade]; -- remplacez par le nom exact de votre base si différent
GO

IF OBJECT_ID(N'dbo.CargoHubSites', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CargoHubSites
    (
        SiteId        INT            IDENTITY(1,1) NOT NULL CONSTRAINT PK_CargoHubSites PRIMARY KEY,
        Code          NVARCHAR(40)   NOT NULL CONSTRAINT UQ_CargoHubSites_Code UNIQUE,
        Name          NVARCHAR(150)  NOT NULL,
        ManagerUserId NVARCHAR(450)  NULL,
        IsActive      BIT            NOT NULL CONSTRAINT DF_CargoHubSites_IsActive DEFAULT (1),
        CreatedAt     DATETIME2(0)   NOT NULL CONSTRAINT DF_CargoHubSites_CreatedAt DEFAULT (SYSUTCDATETIME()),
        UpdatedAt     DATETIME2(0)   NOT NULL CONSTRAINT DF_CargoHubSites_UpdatedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT FK_CargoHubSites_Manager
            FOREIGN KEY (ManagerUserId) REFERENCES dbo.AspNetUsers (Id)
    );
END;
GO

IF OBJECT_ID(N'dbo.CargoHubUserSites', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CargoHubUserSites
    (
        UserId           NVARCHAR(450) NOT NULL CONSTRAINT PK_CargoHubUserSites PRIMARY KEY,
        SiteId           INT           NOT NULL,
        AssignedByUserId NVARCHAR(450) NULL,
        CreatedAt        DATETIME2(0)  NOT NULL CONSTRAINT DF_CargoHubUserSites_CreatedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT FK_CargoHubUserSites_User
            FOREIGN KEY (UserId) REFERENCES dbo.AspNetUsers (Id) ON DELETE CASCADE,
        CONSTRAINT FK_CargoHubUserSites_Site
            FOREIGN KEY (SiteId) REFERENCES dbo.CargoHubSites (SiteId)
    );
END;
GO

/* 1. Table des sites */
IF OBJECT_ID(N'dbo.CargoHubSites', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CargoHubSites
    (
        SiteId        INT            IDENTITY(1,1) NOT NULL CONSTRAINT PK_CargoHubSites PRIMARY KEY,
        Code          NVARCHAR(40)   NOT NULL CONSTRAINT UQ_CargoHubSites_Code UNIQUE,
        Name          NVARCHAR(150)  NOT NULL,
        ManagerUserId NVARCHAR(450)  NULL,
        IsActive      BIT            NOT NULL CONSTRAINT DF_CargoHubSites_IsActive DEFAULT (1),
        CreatedAt     DATETIME2(0)   NOT NULL CONSTRAINT DF_CargoHubSites_CreatedAt DEFAULT (SYSUTCDATETIME()),
        UpdatedAt     DATETIME2(0)   NOT NULL CONSTRAINT DF_CargoHubSites_UpdatedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT FK_CargoHubSites_Manager
            FOREIGN KEY (ManagerUserId) REFERENCES dbo.AspNetUsers (Id)
    );
END;
GO

/* 2. Rattachement Utilisateur -> Site */
IF OBJECT_ID(N'dbo.CargoHubUserSites', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CargoHubUserSites
    (
        UserId           NVARCHAR(450) NOT NULL CONSTRAINT PK_CargoHubUserSites PRIMARY KEY,
        SiteId           INT           NOT NULL,
        AssignedByUserId NVARCHAR(450) NULL,
        CreatedAt        DATETIME2(0)  NOT NULL CONSTRAINT DF_CargoHubUserSites_CreatedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT FK_CargoHubUserSites_User
            FOREIGN KEY (UserId) REFERENCES dbo.AspNetUsers (Id) ON DELETE CASCADE,
        CONSTRAINT FK_CargoHubUserSites_Site
            FOREIGN KEY (SiteId) REFERENCES dbo.CargoHubSites (SiteId)
    );
END;
GO

/* 3. Branding par Admin / Site (chemin public ex: /logos/site-1.png) */
IF OBJECT_ID(N'dbo.CargoHubAdminBrandings', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CargoHubAdminBrandings
    (
        UserId          NVARCHAR(450)  NOT NULL CONSTRAINT PK_CargoHubAdminBrandings PRIMARY KEY,
        SiteId          INT            NULL,
        AppTitle        NVARCHAR(150)  NOT NULL CONSTRAINT DF_CargoHubAdminBrandings_Title DEFAULT (N'Cargo Hub'),
        FreightSubtitle NVARCHAR(250)  NOT NULL CONSTRAINT DF_CargoHubAdminBrandings_Subtitle DEFAULT (N'Fret • Entrepôt • Caisses'),
        LogoUrl         NVARCHAR(500)  NULL,
        UpdatedAt       DATETIME2(0)   NOT NULL CONSTRAINT DF_CargoHubAdminBrandings_UpdatedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT FK_CargoHubAdminBrandings_User
            FOREIGN KEY (UserId) REFERENCES dbo.AspNetUsers (Id) ON DELETE CASCADE,
        CONSTRAINT FK_CargoHubAdminBrandings_Site
            FOREIGN KEY (SiteId) REFERENCES dbo.CargoHubSites (SiteId)
    );
END;
ELSE IF COL_LENGTH(N'dbo.CargoHubAdminBrandings', N'SiteId') IS NULL
BEGIN
    ALTER TABLE dbo.CargoHubAdminBrandings ADD SiteId INT NULL;
END;
GO

/* 4. Colonne SiteId sur les tables métier */
DECLARE @Tables TABLE (TableName SYSNAME);
INSERT INTO @Tables (TableName)
VALUES (N'warehouses'), (N'shipps'), (N'assignes'), (N'WarehouseArchive'), (N'dyfCashregister');

DECLARE @tbl SYSNAME, @sql NVARCHAR(MAX);
DECLARE cur CURSOR LOCAL FAST_FORWARD FOR SELECT TableName FROM @Tables;
OPEN cur;
FETCH NEXT FROM cur INTO @tbl;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF OBJECT_ID(N'dbo.' + @tbl, N'U') IS NOT NULL
       AND COL_LENGTH(N'dbo.' + @tbl, N'SiteId') IS NULL
    BEGIN
        SET @sql = N'ALTER TABLE dbo.' + QUOTENAME(@tbl) + N' ADD SiteId INT NULL;';
        EXEC sp_executesql @sql;
    END;
    FETCH NEXT FROM cur INTO @tbl;
END;
CLOSE cur;
DEALLOCATE cur;
GO
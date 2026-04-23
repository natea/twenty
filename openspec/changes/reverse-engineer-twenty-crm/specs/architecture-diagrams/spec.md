## ADDED Requirements

### Requirement: Provide system context diagram
The deliverables SHALL include a system context diagram showing external actors and major systems.

#### Scenario: Context diagram availability
- **WHEN** diagrams are produced
- **THEN** a system context diagram exists with labeled actors and boundaries

### Requirement: Provide container/service diagram
The deliverables SHALL include a diagram that maps core services, data stores, and communication paths.

#### Scenario: Service topology diagram
- **WHEN** diagrams are produced
- **THEN** a container/service diagram exists that reflects repo packages and runtime roles

### Requirement: Provide deployment topology diagram
The deliverables SHALL include a deployment diagram covering server, worker, database, and cache components.

#### Scenario: Deployment topology
- **WHEN** deployment assets are reviewed
- **THEN** a deployment diagram exists that matches Docker/Helm/k8s layouts

### Requirement: Provide key flow diagrams
The deliverables SHALL include at least two key flow diagrams (e.g., auth, CRUD, workflow automation).

#### Scenario: Flow coverage
- **WHEN** key features are selected for flow diagrams
- **THEN** each flow diagram specifies request paths and async processing steps

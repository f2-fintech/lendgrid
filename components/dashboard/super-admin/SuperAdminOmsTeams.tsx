"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Shield,
  GitBranch,
  Search,
  Loader2,
  Trash2,
  RefreshCw,
  Crown,
  UserCheck,
  AlertCircle,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useSuperAdminPermissions } from "@/lib/super-admin-permissions";
import {
  assignOmsTeamMember,
  fetchAllOmsTeamAssignments,
  fetchOmsSalesUsers,
  OmsTeamAssignment,
  OmsUserItem,
  removeOmsTeamMember,
  updateOmsUserDesignation,
} from "@/lib/oms-teams-api";

const DESIGNATION_OPTIONS = [
  "Sales Executive",
  "Team Leader",
  "Sales Manager",
];

function classifyLevel(designation?: string): "l2" | "l1" | "l0" {
  const d = (designation || "").toLowerCase();
  if (d.includes("manager")) return "l2";
  if (d.includes("team leader") || d.includes("team lead") || d === "tl") return "l1";
  return "l0";
}

function DesignationBadge({ designation }: { designation?: string }) {
  const level = classifyLevel(designation);
  if (level === "l2") {
    return (
      <Badge className="bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[11px]">
        <Crown className="w-3 h-3 mr-1" />
        {designation || "Sales Manager"}
      </Badge>
    );
  }
  if (level === "l1") {
    return (
      <Badge className="bg-blue-500/15 text-blue-500 border border-blue-500/30 text-[11px]">
        <Shield className="w-3 h-3 mr-1" />
        {designation || "Team Leader"}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[11px] text-muted-foreground">
      {designation || "Sales Executive"}
    </Badge>
  );
}

export function SuperAdminOmsTeams() {
  const { toast } = useToast();
  const { canEditProfiles, canDelete } = useSuperAdminPermissions();
  const [users, setUsers] = useState<OmsUserItem[]>([]);
  const [assignments, setAssignments] = useState<OmsTeamAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [savingUserId, setSavingUserId] = useState<number | null>(null);

  // Assign modal state
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [assignLevel, setAssignLevel] = useState<"l1" | "l2">("l1");
  const [assignSupervisorId, setAssignSupervisorId] = useState<string>("");
  const [assignMemberId, setAssignMemberId] = useState<string>("");
  const [assigning, setAssigning] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, teamsRes] = await Promise.all([
        fetchOmsSalesUsers({ page: 1, limit: 300, role: "sales" }),
        fetchAllOmsTeamAssignments("sales"),
      ]);
      setUsers(usersRes.results || []);
      setAssignments(teamsRes || []);
    } catch (err: any) {
      toast({
        title: "Failed to load OMS teams",
        description: err?.message || "Could not load OMS sales users or team assignments.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const managers = useMemo(
    () => users.filter((u) => classifyLevel(u.designation) === "l2"),
    [users]
  );
  const teamLeaders = useMemo(
    () => users.filter((u) => classifyLevel(u.designation) === "l1"),
    [users]
  );
  const executives = useMemo(
    () => users.filter((u) => classifyLevel(u.designation) === "l0"),
    [users]
  );

  const supervisorOptions = useMemo(
    () => (assignLevel === "l2" ? (managers.length ? managers : users) : (teamLeaders.length ? teamLeaders : users)),
    [assignLevel, managers, teamLeaders, users]
  );

  const memberOptions = useMemo(
    () => users.filter((u) => String(u.id) !== assignSupervisorId),
    [users, assignSupervisorId]
  );

  const l1ByMember = useMemo(() => {
    const map = new Map<number, OmsTeamAssignment>();
    for (const a of assignments) {
      if (a.level === "l1") map.set(a.member_id, a);
    }
    return map;
  }, [assignments]);

  const l2ByMember = useMemo(() => {
    const map = new Map<number, OmsTeamAssignment>();
    for (const a of assignments) {
      if (a.level === "l2") map.set(a.member_id, a);
    }
    return map;
  }, [assignments]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.designation?.toLowerCase().includes(q)
    );
  }, [users, search]);

  const unassignedExecutives = useMemo(
    () => executives.filter((u) => !l1ByMember.has(u.id) && !l2ByMember.has(u.id)),
    [executives, l1ByMember, l2ByMember]
  );

  const handleDesignationChange = async (userId: number, designation: string) => {
    setSavingUserId(userId);
    try {
      await updateOmsUserDesignation(userId, designation);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, designation } : u)));
      toast({
        title: "Designation Updated",
        description: `Updated employee role to ${designation}.`,
      });
    } catch (err: any) {
      toast({
        title: "Update Failed",
        description: err?.message || "Failed to update designation.",
        variant: "destructive",
      });
    } finally {
      setSavingUserId(null);
    }
  };

  const handleAssignSubmit = async () => {
    if (!canEditProfiles) return;
    if (!assignSupervisorId || !assignMemberId) {
      toast({
        title: "Selection Required",
        description: "Please select both supervisor and member.",
        variant: "destructive",
      });
      return;
    }
    setAssigning(true);
    try {
      await assignOmsTeamMember({
        memberId: Number(assignMemberId),
        supervisorId: Number(assignSupervisorId),
        level: assignLevel,
        role: "sales",
      });
      toast({
        title: "Team Assignment Saved",
        description: "Member successfully assigned to supervisor.",
      });
      setIsAssignOpen(false);
      setAssignMemberId("");
      await loadData();
    } catch (err: any) {
      toast({
        title: "Assignment Failed",
        description: err?.message || "Unable to assign member.",
        variant: "destructive",
      });
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveAssignment = async (memberId: number, level: "l1" | "l2") => {
    if (!canDelete) return;
    try {
      await removeOmsTeamMember({ memberId, level, role: "sales" });
      toast({
        title: "Assignment Removed",
        description: "Team link removed successfully.",
      });
      await loadData();
    } catch (err: any) {
      toast({
        title: "Remove Failed",
        description: err?.message || "Unable to remove assignment.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading OMS teams & employees...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">OMS Sales Teams</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Assign Sales Executives to Team Leaders (L1) and Team Leaders to Sales Managers (L2) for view-only team tracking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} className="gap-1.5">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          {canEditProfiles && (
            <Button
              size="sm"
              onClick={() => {
                setAssignLevel("l1");
                setAssignSupervisorId("");
                setAssignMemberId("");
                setIsAssignOpen(true);
              }}
              className="gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              Assign Member / TL
            </Button>
          )}
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border/70">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">OMS Sales Staff</p>
              <p className="text-xl font-bold">{users.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/70">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Sales Managers (L2)</p>
              <p className="text-xl font-bold">{managers.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/70">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Team Leaders (L1)</p>
              <p className="text-xl font-bold">{teamLeaders.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/70">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Active Links</p>
              <p className="text-xl font-bold">{assignments.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="hierarchy" className="space-y-4">
        <TabsList>
          <TabsTrigger value="hierarchy" className="gap-1.5">
            <GitBranch className="w-4 h-4" />
            Team Hierarchy ({assignments.length})
          </TabsTrigger>
          <TabsTrigger value="employees" className="gap-1.5">
            <Users className="w-4 h-4" />
            Employees & Designations ({users.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="hierarchy" className="space-y-4">
          {unassignedExecutives.length > 0 && (
            <Card className="border-amber-500/30 bg-amber-500/5">
              <CardContent className="p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-foreground">
                    {unassignedExecutives.length} Sales Executive{unassignedExecutives.length === 1 ? "" : "s"} not assigned to any Team Leader or Manager yet
                  </p>
                  <p className="text-muted-foreground">
                    {unassignedExecutives.slice(0, 8).map((u) => u.username).join(", ")}
                    {unassignedExecutives.length > 8 ? ` +${unassignedExecutives.length - 8} more` : ""}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {managers.map((mgr) => {
              const directReports = assignments.filter(
                (a) => a.supervisor_id === mgr.id && a.level === "l2"
              );
              return (
                <Card key={mgr.id} className="border-border/70">
                  <CardHeader className="pb-3 border-b border-border/50">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-base font-bold">{mgr.username}</CardTitle>
                        <CardDescription className="text-xs">{mgr.email}</CardDescription>
                      </div>
                      <DesignationBadge designation={mgr.designation} />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 space-y-3">
                    {directReports.length === 0 ? (
                      <p className="text-xs text-muted-foreground italic">
                        No Team Leaders or members assigned under this Manager yet.
                      </p>
                    ) : (
                      directReports.map((rep) => {
                        const repUser = rep.member || users.find((u) => u.id === rep.member_id);
                        const repSubordinates = assignments.filter(
                          (a) => a.supervisor_id === rep.member_id && a.level === "l1"
                        );
                        return (
                          <div key={rep.id} className="rounded-lg border border-border/60 bg-muted/20 p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-sm font-semibold truncate">
                                  {repUser?.username || `User #${rep.member_id}`}
                                </span>
                                <DesignationBadge designation={repUser?.designation} />
                              </div>
                              {canDelete && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-destructive hover:text-destructive"
                                  onClick={() => handleRemoveAssignment(rep.member_id, "l2")}
                                  title="Remove from Manager"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              )}
                            </div>
                            {repSubordinates.length > 0 && (
                              <div className="pl-4 border-l-2 border-blue-500/30 space-y-1.5">
                                {repSubordinates.map((sub) => {
                                  const subUser = sub.member || users.find((u) => u.id === sub.member_id);
                                  return (
                                    <div key={sub.id} className="flex items-center justify-between text-xs">
                                      <span className="text-foreground/90">
                                        {subUser?.username || `User #${sub.member_id}`}
                                        <span className="text-muted-foreground ml-1.5">
                                          ({subUser?.email || ""})
                                        </span>
                                      </span>
                                      {canDelete && (
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="h-6 w-6 text-destructive/80 hover:text-destructive"
                                          onClick={() => handleRemoveAssignment(sub.member_id, "l1")}
                                          title="Remove from Team Leader"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </Button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Standalone Team Leaders (not yet reporting to a Manager) */}
          {teamLeaders.filter((tl) => !l2ByMember.has(tl.id)).length > 0 && (
            <Card className="border-border/70">
              <CardHeader className="pb-3 border-b border-border/50">
                <CardTitle className="text-base">Team Leaders (Unassigned to Manager)</CardTitle>
                <CardDescription className="text-xs">
                  These Team Leaders can track their L1 members; assign them to a Sales Manager (L2) if needed.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                {teamLeaders
                  .filter((tl) => !l2ByMember.has(tl.id))
                  .map((tl) => {
                    const tlMembers = assignments.filter(
                      (a) => a.supervisor_id === tl.id && a.level === "l1"
                    );
                    return (
                      <div key={tl.id} className="rounded-lg border border-border/60 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-semibold">{tl.username}</p>
                            <p className="text-xs text-muted-foreground">{tl.email}</p>
                          </div>
                          <DesignationBadge designation={tl.designation} />
                        </div>
                        {tlMembers.length === 0 ? (
                          <p className="text-xs text-muted-foreground italic">No L1 members assigned.</p>
                        ) : (
                          <div className="pl-3 border-l-2 border-blue-500/30 space-y-1">
                            {tlMembers.map((sub) => {
                              const subUser = sub.member || users.find((u) => u.id === sub.member_id);
                              return (
                                <div key={sub.id} className="flex items-center justify-between text-xs">
                                  <span>{subUser?.username || `User #${sub.member_id}`}</span>
                                  {canDelete && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="h-6 w-6 text-destructive/80 hover:text-destructive"
                                      onClick={() => handleRemoveAssignment(sub.member_id, "l1")}
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </Button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="employees" className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search OMS sales employee by name, email, or designation..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Card className="border-border/70 overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="text-xs">Employee</TableHead>
                  <TableHead className="text-xs">Current Designation</TableHead>
                  <TableHead className="text-xs">L1 Team Leader</TableHead>
                  <TableHead className="text-xs">L2 Sales Manager</TableHead>
                  <TableHead className="text-xs w-52">Set Designation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((emp) => {
                  const l1 = l1ByMember.get(emp.id);
                  const l2 = l2ByMember.get(emp.id);
                  const currentValue = DESIGNATION_OPTIONS.includes(emp.designation || "")
                    ? emp.designation
                    : "";
                  return (
                    <TableRow key={emp.id}>
                      <TableCell>
                        <p className="font-semibold text-xs">{emp.username}</p>
                        <p className="text-[11px] text-muted-foreground">{emp.email}</p>
                      </TableCell>
                      <TableCell>
                        <DesignationBadge designation={emp.designation} />
                      </TableCell>
                      <TableCell className="text-xs">
                        {l1 ? (
                          <div className="flex items-center gap-1.5">
                            <span>{l1.supervisor?.username || `#${l1.supervisor_id}`}</span>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleRemoveAssignment(emp.id, "l1")}
                                className="text-destructive hover:underline text-[11px]"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {l2 ? (
                          <div className="flex items-center gap-1.5">
                            <span>{l2.supervisor?.username || `#${l2.supervisor_id}`}</span>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleRemoveAssignment(emp.id, "l2")}
                                className="text-destructive hover:underline text-[11px]"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={currentValue}
                          disabled={!canEditProfiles || savingUserId === emp.id}
                          onValueChange={(val) => {
                            if (!canEditProfiles) return;
                            void handleDesignationChange(emp.id, val);
                          }}
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder={emp.designation || "Set designation"} />
                          </SelectTrigger>
                          <SelectContent>
                            {DESIGNATION_OPTIONS.map((opt) => (
                              <SelectItem key={opt} value={opt} className="text-xs">
                                {opt}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-xs text-muted-foreground">
                      No OMS sales employees found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Assign Member Dialog */}
      <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Assign OMS Team Member</DialogTitle>
            <DialogDescription className="text-xs">
              Link a Sales Executive to a Team Leader (L1) or a Team Leader/Member to a Sales Manager (L2).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Reporting Level</Label>
              <Select
                value={assignLevel}
                onValueChange={(v: "l1" | "l2") => {
                  setAssignLevel(v);
                  setAssignSupervisorId("");
                }}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="l1" className="text-xs">
                    L1 — Reports to Team Leader
                  </SelectItem>
                  <SelectItem value="l2" className="text-xs">
                    L2 — Reports to Sales Manager
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">
                {assignLevel === "l2" ? "Select Sales Manager (L2)" : "Select Team Leader (L1)"}
              </Label>
              <Select value={assignSupervisorId} onValueChange={setAssignSupervisorId}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Choose supervisor..." />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {supervisorOptions.map((sup) => (
                    <SelectItem key={sup.id} value={String(sup.id)} className="text-xs">
                      {sup.username} ({sup.designation || sup.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Select Member</Label>
              <Select value={assignMemberId} onValueChange={setAssignMemberId}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Choose team member..." />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {memberOptions.map((mem) => (
                    <SelectItem key={mem.id} value={String(mem.id)} className="text-xs">
                      {mem.username} ({mem.designation || mem.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => setIsAssignOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleAssignSubmit} disabled={assigning}>
              {assigning ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              Save Assignment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

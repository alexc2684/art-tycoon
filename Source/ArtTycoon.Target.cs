using UnrealBuildTool;
public class ArtTycoonTarget : TargetRules
{
    public ArtTycoonTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("ArtTycoon");
    }
}
